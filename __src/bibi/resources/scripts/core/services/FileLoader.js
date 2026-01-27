/**
 * FileLoader Service
 *
 * Responsibility: Handle network operations, file downloading, and extraction from archives
 * Dependencies:
 * - book (for Package.Manifest, ExtractionPolicy, Path)
 * - bibi (for ErrorMessages)
 * - rangeLoader (for archive extraction)
 * - contentTypeRegistry (for isBin, getContentType, createBlobURL)
 * - getPreprocessor (lazy function to get Preprocessor service to avoid circular dependency)
 */

export default class FileLoader {
    constructor(book, bibi, operator, contentTypeRegistry) {
        this.book = book;
        this.bibi = bibi;
        this.operator = operator; // Reference to operator to access RangeLoader
        this.contentTypeRegistry = contentTypeRegistry;
        this.getPreprocessor = null; // Will be set later to avoid circular dependency

        // Bind methods that will be exposed
        this.src = this._src.bind(this);
        this.cancelExtraction = this._cancelExtraction.bind(this);
        this.extract = this._extract.bind(this);
        this.download = this._download.bind(this);
        this.file = this._file.bind(this);
    }

    /**
     * Set the preprocessor getter function (lazy initialization to avoid circular dependency)
     */
    setPreprocessorGetter(getPreprocessor) {
        this.getPreprocessor = getPreprocessor;
    }

    /**
     * Normalize source and register in manifest
     * @param {Object} source - Source object with Path property
     * @returns {Object} Normalized source from manifest
     */
    _src(source) {
        if(!this.book.Package.Manifest[source.Path]) {
            this.book.Package.Manifest[source.Path] = source;
        }
        if(!source['media-type']) {
            source['media-type'] = this.contentTypeRegistry.getContentType(source.Path);
        }
        return this.book.Package.Manifest[source.Path];
    }

    /**
     * Cancel extraction of a source
     * @param {Object} source - Source to cancel extraction for
     * @returns {Promise} Promise that resolves when cancelled
     */
    _cancelExtraction(source) {
        if(source.Resources) {
            source.Resources.forEach(Res =>
                Res.Retlieved ? Promise.resolve() : this.operator.RangeLoader.abort(Res.Path)
            );
        }
        return source.Retlieved ? Promise.resolve() : this.operator.RangeLoader.abort(source.Path);
    }

    /**
     * Extract file from archive using RangeLoader
     * @param {Object} source - Source to extract
     * @returns {Promise<Object>} Promise resolving to source with content
     */
    _extract(source) {
        source = this.src(source);
        if(source.Retlieving) return source.Retlieving;
        if(source.Content) return Promise.resolve(source);
        if(source.URI) return this.download(source);

        return source.Retlieving = this.operator.RangeLoader.getBuffer(source.Path).then(ABuf => {
            if(this.contentTypeRegistry.isBinary(source)) {
                source.DataType = 'Blob';
                source.Content = new Blob([ABuf], { type: source['media-type'] });
            } else {
                source.DataType = 'Text';
                source.Content = new TextDecoder('utf-8').decode(new Uint8Array(ABuf));
            }
            source.Retlieved = true;
            delete source.Retlieving;
            return source;
        }).catch(Err => {
            delete source.Retlieving;
            return Promise.reject(
                    /404/.test(Err) ? this.bibi.ErrorMessages.NotFound :
                /aborted/.test(Err) ? this.bibi.ErrorMessages.Canceled :
                  /fetch/.test(Err) ? this.bibi.ErrorMessages.CORSBlocked :
              /not found/.test(Err) ? this.bibi.ErrorMessages.DataInvalid :
                /invalid/.test(Err) ? this.bibi.ErrorMessages.DataInvalid :
                Err
            );
        });
    }

    /**
     * Download file via XHR
     * @param {Object} source - Source to download
     * @returns {Promise<Object>} Promise resolving to source with content
     */
    _download(source/*, Opt = {}*/) {
        source = this.src(source);
        if(source.Retlieving) return source.Retlieving;
        if(source.Content) return Promise.resolve(source);

        const IsBin = this.contentTypeRegistry.isBinary(source);
        const XHR = new XMLHttpRequest();
        const RemotePath = source.URI ? source.URI :
            (/^([a-z]+:\/\/|\/)/.test(source.Path) ? '' : this.book.Path + '/') + source.Path;

        return source.Retlieving = new Promise((resolve, reject) => {
            XHR.open('GET', RemotePath, true);
            XHR.responseType = IsBin ? 'blob' : 'text';
            XHR.onloadend = () => XHR.status == 200 ? resolve() : reject();
            XHR.onerror = () => reject();
            XHR.send(null);
        }).then(() => {
            source.DataType = IsBin ? 'Blob' : 'Text';
            source.Content = XHR.response;
            source.Retlieved = true;
            delete source.Retlieving;
            return source;
        }).catch(() => {
            delete source.Retlieving;
            return Promise.reject(
                XHR.status == 404 ? this.bibi.ErrorMessages.NotFound :
                XHR.status ==   0 ? this.bibi.ErrorMessages.CORSBlocked :
                XHR.status + ' ' + XHR.statusText
            );
        });
    }

    /**
     * Main file loading method - handles extraction or download based on policy
     * @param {Object} source - Source to load
     * @param {Object} opt - Options object
     * @param {boolean} opt.URI - If true, return URI instead of content
     * @param {Function} opt.initialize - Function to call on source before preprocessing
     * @param {boolean} opt.Preprocess - Whether to preprocess the file
     * @returns {Promise<Object>} Promise resolving to loaded source
     */
    _file(source, opt = {}) {
        return new Promise((resolve, reject) => {
            source = this.src(source);
            if(opt.URI && source.URI) return resolve(source);

            (() => {
                if(source.Content) return Promise.resolve(source);
                if(source.URI || !this.book.ExtractionPolicy) return this.download(source);
                switch(this.book.ExtractionPolicy) {
                    case 'on-the-fly': return this.extract(source);
                    case 'at-once':    return Promise.reject(`File Not Included: "${source.Path}"`);
                }
            })().then(source => {
                if(typeof opt.initialize == 'function') opt.initialize(source);
                // Use preprocessor if available and requested
                if(opt.Preprocess && !source.Preprocessed && this.getPreprocessor) {
                    const preprocessor = this.getPreprocessor();
                    return preprocessor.preprocess(source);
                }
                return source;
            }).then(source => {
                if(opt.URI) {
                    if(!source.URI) {
                        source.URI = this.contentTypeRegistry.createBlobURL(
                            source.DataType,
                            source.Content,
                            source['media-type']
                        );
                    }
                    source.Content = '';
                }
                resolve(source);
            }).catch(reject);
        });
    }
}
