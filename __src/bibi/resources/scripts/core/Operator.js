import sML from 'sml.js';
import SessionManager from './SessionManager.js';
import ContentTypeRegistry from './services/ContentTypeRegistry.js';
import Logger from './services/Logger.js';
import PathResolver from './services/PathResolver.js';
import CSSManager from './services/CSSManager.js';
import FileLoader from './services/FileLoader.js';
import Preprocessor from './services/Preprocessor.js';

export default class Operator {
    constructor() {
        // Initialize ContentTypeRegistry service
        const contentTypeRegistry = new ContentTypeRegistry();
        this.ContentTypes = contentTypeRegistry.contentTypes;
        this.getContentType = contentTypeRegistry.getContentType.bind(contentTypeRegistry);
        this.isBin = contentTypeRegistry.isBinary.bind(contentTypeRegistry);
        this.createBlobURL = contentTypeRegistry.createBlobURL.bind(contentTypeRegistry);

        // Initialize Logger service (will be fully configured in _init)
        this.logger = new Logger(null, sML);  // bibi will be set later
        this.log = this.logger.log;
        this.log.initialize = this.logger.initialize.bind(this.logger);  // Expose initialize on log function
        this.error = this.logger.error;
        this.stamp = this.logger.stamp;
        this.getTimeLabel = this.logger.getTimeLabel;
        this.TimeCard = this.logger.timeCard;

        // Initialize PathResolver service (book will be set in initialize)
        this.pathResolver = new PathResolver(null);
        this.getPath = this.pathResolver.getPath;
        this.fullPath = this.pathResolver.fullPath;

        // Initialize CSSManager service
        this.cssManager = new CSSManager(sML);
        this.editCSSRules = this.cssManager.editCSSRules;
        this.editCSSRulesOfStyleSheet = this.cssManager.editCSSRulesOfStyleSheet;
    }

    initialize(Bibi, I, S, R, U, B, L, E, X) {
        this.Bibi = Bibi;
        this.I = I;
        this.S = S;
        this.R = R;
        this.U = U;
        this.B = B;
        this.L = L;
        this.E = E;
        this.X = X;

        // Set Logger dependencies (bibi.heart.js will call O.log.initialize(Bibi, U) later)
        this.logger.setDependencies(this.I, this.E);

        // Initialize PathResolver with book reference
        this.pathResolver.setBook(this.B);

        // FileLoader will be initialized in _init() after RangeLoader is set up

        this._init();
    }
    
    _init() {
        const O = this;
        const Bibi = this.Bibi;
        const I = this.I;
        const S = this.S;
        const R = this.R;
        const U = this.U;
        const B = this.B;
        const L = this.L;
        const E = this.E;
        const X = this.X;

        
        const Session = new SessionManager();
        O.Cookies = Session.Cookies;
        O.Biscuits = Session.Biscuits;
        
        
        O.isToBeExtractedIfNecessary = (Path) => {
            if(!Path || !S['extract-if-necessary'].length) return false;
            if(S['extract-if-necessary'].includes('*')) return true;
            if(S['extract-if-necessary'].includes( '')) return !/(\.[\w\d]+)+$/.test(Path);
            for(let l = S['extract-if-necessary'].length, i = 0; i < l; i++) if(new RegExp(S['extract-if-necessary'][i].replace(/\./g, '\\.') + '$', 'i').test(Path)) return true;
            return false;
        };
        
        
        // Initialize FileLoader and Preprocessor services (with circular dependency resolution)
        O.RangeLoader = null;
        const contentTypeRegistry = new ContentTypeRegistry();
        O.fileLoader = new FileLoader(B, Bibi, O, contentTypeRegistry);

        // Initialize Preprocessor service
        O.preprocessor = new Preprocessor(
            () => O.fileLoader, // Lazy getter to avoid circular dependency
            B,
            O.pathResolver,
            contentTypeRegistry,
            sML
        );

        // Connect FileLoader and Preprocessor (circular dependency resolution)
        O.fileLoader.setPreprocessorGetter(() => O.preprocessor);

        // Expose FileLoader methods for backward compatibility
        O.src = O.fileLoader.src;
        O.cancelExtraction = O.fileLoader.cancelExtraction;
        O.extract = O.fileLoader.extract;
        O.download = O.fileLoader.download;
        O.file = O.fileLoader.file;

        // Expose Preprocessor methods for backward compatibility
        O.preprocess = O.preprocessor.preprocess;
        O.preprocess.getSetting = O.preprocessor.getSetting;
        O.preprocess.Settings = O.preprocessor.settings;

        // Note: O.extract, O.download, O.file are now handled by FileLoader service

        O.tryRangeRequest = (Path = Bibi.Script.src, Bytes = '0-0') => new Promise((resolve, reject) => {
            const XHR = new XMLHttpRequest();
            XHR.onloadend = () => XHR.status != 206 ? reject() : resolve();
            XHR.open('GET', Path, true);
            XHR.setRequestHeader('Range', 'bytes=' + Bytes);
            XHR.send(null);
        });

        // Note: O.preprocess, O.preprocess.getSetting, O.preprocess.Settings are now handled by Preprocessor service

        O.openDocument = (Source) => O.file(Source).then(Source => (new DOMParser()).parseFromString(Source.Content, /\.(xml|opf|ncx)$/i.test(Source.Path) ? 'text/xml' : 'text/html'));

        // Note: O.editCSSRules and O.editCSSRulesOfStyleSheet are now handled by CSSManager service
        // (initialized in constructor)
        
        
        O.getWritingMode = (Ele) => {
            const CS = getComputedStyle(Ele);
                 if(!O.WritingModeProperty)                            return (CS['direction'] == 'rtl' ? 'rl-tb' : 'lr-tb');
            else if(     /^vertical-/.test(CS[O.WritingModeProperty])) return (CS['direction'] == 'rtl' ? 'bt' : 'tb') + '-' + (/-lr$/.test(CS[O.WritingModeProperty]) ? 'lr' : 'rl');
            else if(   /^horizontal-/.test(CS[O.WritingModeProperty])) return (CS['direction'] == 'rtl' ? 'rl' : 'lr') + '-' + (/-bt$/.test(CS[O.WritingModeProperty]) ? 'bt' : 'tb');
            else if(/^(lr|rl|tb|bt)-/.test(CS[O.WritingModeProperty])) return CS[O.WritingModeProperty];
        };
        
        
        O.getElementInnerText = (Ele) => {
            let InnerText = 'InnerText';
            const Copy = document.createElement('div');
            Copy.innerHTML = Ele.innerHTML.replace(/ (src(set)?|source|(xlink:)?href)=/g, ' data-$1=');
            sML.forEach(Copy.querySelectorAll('svg'   ))(Ele => Ele.parentNode.removeChild(Ele));
            sML.forEach(Copy.querySelectorAll('video' ))(Ele => Ele.parentNode.removeChild(Ele));
            sML.forEach(Copy.querySelectorAll('audio' ))(Ele => Ele.parentNode.removeChild(Ele));
            sML.forEach(Copy.querySelectorAll('img'   ))(Ele => Ele.parentNode.removeChild(Ele));
            sML.forEach(Copy.querySelectorAll('script'))(Ele => Ele.parentNode.removeChild(Ele));
            sML.forEach(Copy.querySelectorAll('style' ))(Ele => Ele.parentNode.removeChild(Ele));
            /**/ if(typeof Copy.textContent != 'undefined') InnerText = Copy.textContent;
            else if(typeof Copy.innerText   != 'undefined') InnerText = Copy.innerText;
            return InnerText.replace(/[\r\n\s\t ]/g, '');
        };
        
        
        O.getElementCoord = (Ele, OPa) => {
            const Coord = { X: Ele.offsetLeft, Y: Ele.offsetTop };
            OPa = OPa && OPa.tagName ? OPa : null;
            while(Ele.offsetParent != OPa) Ele = Ele.offsetParent, Coord.X += Ele.offsetLeft, Coord.Y += Ele.offsetTop;
            return Coord;
        };
        
        
        O.getViewportZooming = () => document.body.clientWidth / window.innerWidth;

        // Note: O.getPath and O.fullPath are now handled by PathResolver service
        // (initialized in constructor and set in initialize())
        
        
        O.getViewportByMetaContent = (Str) => {
            if(typeof Str == 'string' && /width/.test(Str) && /height/.test(Str)) {
                Str = Str.replace(/\s+/g, '');
                const W = Str.replace( /^.*?width=(\d+).*$/, '$1') * 1;
                const H = Str.replace(/^.*?height=(\d+).*$/, '$1') * 1;
                if(!isNaN(W) && !isNaN(H)) return { Width: W, Height: H };
            }
            return null;
        };
        
        O.getViewportByViewBox = (Str) => {
            if(typeof Str == 'string') {
                const XYWH = Str.replace(/^\s+/, '').replace(/\s+$/, '').split(/\s+/);
                if(XYWH.length == 4) {
                    const W = XYWH[2] * 1;// - XYWH[0] * 1;
                    const H = XYWH[3] * 1;// - XYWH[1] * 1;
                    if(!isNaN(W) && !isNaN(H)) return { Width: W, Height: H };
                }
            }
            return null;
        };
        
        O.getViewportByImage = (Img) => {
            if(Img && /^img$/i.test(Img.tagName)) {
                const ImageStyle = getComputedStyle(Img);
                return { Width: parseInt(ImageStyle.width), Height: parseInt(ImageStyle.height) };
            }
            return null;
        };
        
        O.getViewportByOriginalResolution = (Str) => {
            if(typeof Str == 'string') {
                const WH = Str.replace(/\s+/, '').split('x');
                if(WH.length == 2) {
                    const W = WH[0] * 1;
                    const H = WH[1] * 1;
                    if(!isNaN(W) && !isNaN(H)) return { Width: W, Height: H };
                }
            }
            return null;
        };
        
        
        O.isPointableContent = (Ele) => {
            while(Ele) {
                if(/^(a|audio|video)$/i.test(Ele.tagName)) return true;
                Ele = Ele.parentElement;
            }
            return false;
        };
        
        
        O.stopPropagation = (Eve) => { Eve.stopPropagation(); return false; };
        
        O.preventDefault  = (Eve) => { Eve.preventDefault();  return false; };
        
        
        O.getBibiEvent = (Eve) => {
            if(!Eve) return {};
            const Coord = O.getBibiEventCoord(Eve);
            const FlipperWidth = S['flipper-width'];
            const Ratio = {
                X: Coord.X / window.innerWidth,
                Y: Coord.Y / window.innerHeight
            };
            let BorderT, BorderR, BorderB, BorderL;
            if(FlipperWidth < 1) { // Ratio
                BorderL = BorderT =     FlipperWidth;
                BorderR = BorderB = 1 - FlipperWidth;
            } else { // Pixel to Ratio
                BorderL = FlipperWidth / window.innerWidth;
                BorderT = FlipperWidth / window.innerHeight;
                BorderR = 1 - BorderL;
                BorderB = 1 - BorderT;
            }
            const Division = { /* 9: 5 */ };
                 if(Ratio.X < BorderL          ) Division.X = 'left';//,   Division[9] -= 1;
            else if(          BorderR < Ratio.X) Division.X = 'right';//,  Division[9] += 1;
            else                                 Division.X = 'center';
                 if(Ratio.Y < BorderT          ) Division.Y = 'top';//,    Division[9] -= 3;
            else if(          BorderB < Ratio.Y) Division.Y = 'bottom';//, Division[9] += 3;
            else                                 Division.Y = 'middle';
            return {
                Target: Eve.target,
                Coord: Coord,
                Ratio: Ratio,
                Division: Division
            };
        };
        
        O.getBibiEventCoord = (Eve) => { let Coord = { X: 0, Y: 0 };
            if(/^touch/.test(Eve.type)) {
                Coord.X = Eve.changedTouches[0].pageX;
                Coord.Y = Eve.changedTouches[0].pageY;
            } else {
                Coord.X = Eve.pageX;
                Coord.Y = Eve.pageY;
            }
            Coord = O.getCoordInViewport(Coord, Eve.target.ownerDocument);/*
            console.log(
                `[${ Eve.target.ownerDocument == document ? 'PARENT' : 'CHILD' }]`,
                Coord,
                {
                    X: Eve.screenX - window.screenX - (window.outerWidth  - window.innerWidth),
                    Y: Eve.screenY - window.screenY - (window.outerHeight - window.innerHeight)
                },
                Eve
            );//*/
            return Coord;
        };
        
        O.getCoordInViewport = (Coord, Doc) => {
            if(Doc == document) {
                Coord.X -= O.Body.scrollLeft;
                Coord.Y -= O.Body.scrollTop;
            } else {
                const Main = R.Main;
                const MainTransformation = I.Loupe.CurrentTransformation || { Scale: 1, TranslateX: 0, TranslateY: 0 };
                const MainScale = MainTransformation.Scale;
                const MainTransformOriginX_InMain = Main.offsetWidth  / 2;
                const MainTransformOriginY_InMain = Main.offsetHeight / 2;
                const MainTranslationX = MainTransformation.TranslateX;
                const MainTranslationY = MainTransformation.TranslateY;
                const Item = Doc.documentElement.Item;
                const ItemScale = Item.Scale;
                const ItemCoordInMain = O.getElementCoord(Item, Main);
                if(Item['rendition:layout'] != 'pre-paginated' && !Item.Outsourcing) ItemCoordInMain.X += S['item-padding-left'], ItemCoordInMain.Y += S['item-padding-top'];
                Coord.X = Math.floor(Main.offsetLeft + ((MainTransformOriginX_InMain + MainTranslationX) + ((((ItemCoordInMain.X + (Coord.X * ItemScale)) - Main.scrollLeft) - MainTransformOriginX_InMain) * MainScale)));
                Coord.Y = Math.floor(Main.offsetTop  + ((MainTransformOriginY_InMain + MainTranslationY) + ((((ItemCoordInMain.Y + (Coord.Y * ItemScale)) - Main.scrollTop ) - MainTransformOriginY_InMain) * MainScale)));
                //                  (MainCoord       + ((MainTransformOrigin_in_Main + MainTranslation ) + ((((ItemCoord_in_Main + Coord_in_Item        ) - ScrolledLength ) - MainTransformOrigin_in_Main) * MainScale)))
                //                  (MainCoord       + ((MainTransformOrigin_in_Main + MainTranslation ) + (((Coord_in_Main                               - ScrolledLength ) - MainTransformOrigin_in_Main) * MainScale)))
                //                  (MainCoord       + ((MainTransformOrigin_in_Main + MainTranslation ) + ((Coord_in_Viewport_of_Main                                       - MainTransformOrigin_in_Main) * MainScale)))
                //                  (MainCoord       + ((MainTransformOrigin_in_Main + MainTranslation ) + (Coord_from_MainTransformOrigin_in_Main                                                          * MainScale)))
                //                  (MainCoord       + (MainTransformOrigin_in_Translated-Main           + Coord_from_TransformOrigin_in_Scaled-Main                                                                    ))
                //                  (MainCoord       + Coord_in_Transformed-Main                                                                                                                                         )
                //                  Coord
            }
            return Coord;
        };
        
        
        // Old O.Cookies and O.Biscuits removed. Replaced by SessionManager.
        
        
        
        
        
        //==============================================================================================================================================
        //----------------------------------------------------------------------------------------------------------------------------------------------
        
        //-- Events
        
        //----------------------------------------------------------------------------------------------------------------------------------------------
        
        
        // Old E (Events) definition removed. Replaced by EventManager.
        
        
        
        
        
        //==============================================================================================================================================
        //----------------------------------------------------------------------------------------------------------------------------------------------
        
        //-- Messages
        
        //----------------------------------------------------------------------------------------------------------------------------------------------
        
        
        
    }
}
