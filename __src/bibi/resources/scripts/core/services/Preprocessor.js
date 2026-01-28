/**
 * Preprocessor Service
 *
 * Responsibility: Preprocess CSS, HTML, and SVG files
 * - Resolves @import statements and url() references
 * - Inlines resources as blob URLs
 * - Applies browser-specific CSS fixes
 *
 * Dependencies:
 * - getFileLoader (lazy function to avoid circular dependency)
 * - book (for Language property)
 * - pathResolver (for getPath)
 * - contentTypeRegistry (for src)
 * - sml (for UA browser detection)
 */

export default class Preprocessor {
    constructor(getFileLoader, book, pathResolver, contentTypeRegistry, sml) {
        this.getFileLoader = getFileLoader; // Function that returns FileLoader instance
        this.book = book;
        this.pathResolver = pathResolver;
        this.contentTypeRegistry = contentTypeRegistry;
        this.sml = sml;

        // Bind methods
        this.preprocess = this._preprocess.bind(this);
        this.getSetting = this._getSetting.bind(this);

        // Initialize settings
        this._initializeSettings();
    }

    /**
     * Initialize preprocessing settings for different file types
     */
    _initializeSettings() {
        this.settings = {
            'css': {
                ReplaceRules: [
                    [/\/\*[.\s\S]*?\*\/|[^\{\}]+\{\s*\}/gm, ''], // Remove comments and empty rules
                    [/[\r\n]+/g, '\n'] // Normalize line breaks
                ],
                ResolveRules: [{
                    getRE: () => /@import\s+["'](?!(?:https?|data):)(.+?)['"]/g,
                    PathRef: '$1',
                    Patterns: [{ Extensions: 'css' }]
                }, {
                    getRE: () => /@import\s+url\(["']?(?!(?:https?|data):)(.+?)['"]?\)/g,
                    PathRef: '$1',
                    Patterns: [{ Extensions: 'css' }]
                }, {
                    getRE: () => /url\(["']?(?!(?:https?|data):)(.+?)['"]?\)/g,
                    PathRef: '$1',
                    Patterns: [{ Extensions: 'gif|png|jpe?g|svg|ttf|otf|woff' }]
                }],
                init: () => {
                    const cssSettings = this.settings['css'];
                    const RRs = cssSettings.ReplaceRules;

                    // Common fixes
                    RRs.push([/(-(epub|webkit)-)?column-count\s*:\s*1\s*([;\}])/gm, 'column-count: auto$3']);
                    RRs.push([/(-(epub|webkit)-)?text-underline-position\s*:/gm, 'text-underline-position:']);

                    // Browser-specific fixes
                    if(this.sml.UA.Chromium || this.sml.UA.WebKit) {
                        return cssSettings;
                    }

                    RRs.push([/-(epub|webkit)-/gm, '']);

                    if(this.sml.UA.Gecko) {
                        RRs.push([/text-combine-horizontal\s*:\s*([^;\}]+)\s*([;\}])/gm, 'text-combine-upright: $1$2']);
                        RRs.push([/text-combine\s*:\s*horizontal\s*([;\}])/gm, 'text-combine-upright: all$1']);
                        return cssSettings;
                    }

                    if(this.sml.UA.EdgeHTML) {
                        RRs.push([/text-combine-(upright|horizontal)\s*:\s*([^;\}\s]+)\s*([;\}])/gm, 'text-combine-horizontal: $2; text-combine-upright: $2$3']);
                        RRs.push([/text-combine\s*:\s*horizontal\s*([;\}])/gm, 'text-combine-horizontal: all; text-combine-upright: all$1']);
                    }

                    if(this.sml.UA.Trident) {
                        RRs.push([/writing-mode\s*:\s*vertical-rl\s*([;\}])/gm,   'writing-mode: tb-rl$1']);
                        RRs.push([/writing-mode\s*:\s*vertical-lr\s*([;\}])/gm,   'writing-mode: tb-lr$1']);
                        RRs.push([/writing-mode\s*:\s*horizontal-tb\s*([;\}])/gm, 'writing-mode: lr-tb$1']);
                        RRs.push([/text-combine-(upright|horizontal)\s*:\s*([^;\}\s]+)\s*([;\}])/gm, '-ms-text-combine-horizontal: $2$3']);
                        RRs.push([/text-combine\s*:\s*horizontal\s*([;\}])/gm, '-ms-text-combine-horizontal: all$1']);
                    }

                    // Language-specific fixes
                    if(/^(zho?|chi|kor?|ja|jpn)$/.test(this.book.Language)) {
                        RRs.push([/text-align\s*:\s*justify\s*([;\}])/gm, 'text-align: justify; text-justify: inter-ideograph$1']);
                    }

                    return cssSettings;
                }
            },
            'svg': {
                ReplaceRules: [
                    [/<!--\s+[.\s\S]*?\s+-->/gm, ''] // Remove comments
                ],
                ResolveRules: [{
                    getRE: (Att) => new RegExp('<\\??[a-zA-Z:\\-]+[^>]*? (' + Att + ')\\s*=\\s*["\'](?!(?:https?|data):)(.+?)[\'"]', 'g'),
                    PathRef: '$2',
                    Patterns: [
                        { Attribute: 'href',           Extensions: 'css' },
                        { Attribute: 'src',            Extensions: 'svg' },
                        { Attribute: 'src|xlink:href', Extensions: 'gif|png|jpe?g' }
                    ]
                }]
            },
            'html?|xht(ml)?|xml': {
                ReplaceRules: [
                    [/<!--\s+[.\s\S]*?\s+-->/gm, ''] // Remove comments
                ],
                ResolveRules: [{
                    getRE: (Att) => new RegExp('<\\??[a-zA-Z:\\-]+[^>]*? (' + Att + ')\\s*=\\s*["\'](?!(?:https?|data):)(.+?)[\'"]', 'g'),
                    PathRef: '$2',
                    Patterns: [
                        { Attribute: 'href',           Extensions: 'css' },
                        { Attribute: 'src',            Extensions: 'js|svg' },
                        { Attribute: 'src|xlink:href', Extensions: 'gif|png|jpe?g|mp([34]|e?g)|m4[av]' },
                        { Attribute: 'poster',         Extensions: 'gif|png|jpe?g' }
                    ]
                }]
            }
        };
    }

    /**
     * Get preprocessing setting for a file based on its extension
     * @param {string} filePath - File path to get setting for
     * @returns {Object|null} Preprocessing setting or null if no match
     */
    _getSetting(filePath) {
        const PpSs = this.settings;
        for(const Ext in PpSs) {
            if(new RegExp('\\.(' + Ext + ')$', 'i').test(filePath)) {
                return typeof PpSs[Ext].init == 'function' ? PpSs[Ext].init() : PpSs[Ext];
            }
        }
        return null;
    }

    /**
     * Preprocess a source file
     * - Apply replace rules (remove comments, normalize formatting)
     * - Resolve and inline external resources (@import, url(), src, href attributes)
     *
     * @param {Object} source - Source object with Path and Content
     * @returns {Promise<Object>} Promise resolving to preprocessed source
     */
    _preprocess(source) {
        const fileLoader = this.getFileLoader();

        source = fileLoader.src(source);
        const Resources = [];
        const Setting = this.getSetting(source.Path);

        if(!Setting) {
            return Promise.resolve(source);
        }

        const Promises = [];

        // Apply replace rules (text transformations)
        if(Setting.ReplaceRules) {
            source.Content = Setting.ReplaceRules.reduce(
                (SourceContent, Rule) => SourceContent.replace(Rule[0], Rule[1]),
                source.Content
            );
        }

        // Resolve and inline external resources
        if(Setting.ResolveRules) {
            const FileDir = source.Path.replace(/\/?[^\/]+$/, '');

            Setting.ResolveRules.forEach(ResolveRule => {
                ResolveRule.Patterns.forEach(Pattern => {
                    const ResRE = ResolveRule.getRE(Pattern.Attribute || Pattern.Extensions);
                    const Reses = source.Content.match(ResRE);

                    if(!Reses) return;

                    const ExtRE = new RegExp('\\.(' + Pattern.Extensions + ')$', 'i');

                    Reses.forEach(Res => {
                        const ResPathInSource = Res.replace(ResRE, ResolveRule.PathRef);
                        const ResPaths = this.pathResolver.getPath(
                            FileDir,
                            (!/^(\.*\/+|#)/.test(ResPathInSource) ? './' : '') + ResPathInSource
                        ).split('#');

                        if(!ExtRE.test(ResPaths[0])) return;

                        const Resource = fileLoader.src({ Path: ResPaths[0] });
                        Resources.push(Resource);

                        Promises.push(
                            fileLoader.file(Resource, { Preprocess: true, URI: true }).then(ChildSource => {
                                ResPaths[0] = ChildSource.URI;
                                source.Content = source.Content.replace(
                                    Res,
                                    Res.replace(ResPathInSource, ResPaths.join('#'))
                                );
                            })
                        );
                    });
                });
            });
        }

        return Promise.all(Promises).then(() => {
            source.Preprocessed = true;
            source.Resources = Resources;
            return source;
        });
    }
}
