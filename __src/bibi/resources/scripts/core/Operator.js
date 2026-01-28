import sML from 'sml.js';
import SessionManager from './SessionManager.js';
import ContentTypeRegistry from './services/ContentTypeRegistry.js';
import Logger from './services/Logger.js';
import PathResolver from './services/PathResolver.js';
import CSSManager from './services/CSSManager.js';
import FileLoader from './services/FileLoader.js';
import Preprocessor from './services/Preprocessor.js';
import GeometryCalculator from './services/GeometryCalculator.js';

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

        // Initialize GeometryCalculator service
        // Note: O.Body is set in bibi.heart.js before O.initialize() is called
        O.geometryCalculator = new GeometryCalculator(R, I, S, O.Body);

        // Expose GeometryCalculator methods for backward compatibility
        O.getElementCoord = O.geometryCalculator.getElementCoord;
        O.getViewportZooming = O.geometryCalculator.getViewportZooming;
        O.getViewportByMetaContent = O.geometryCalculator.getViewportByMetaContent;
        O.getViewportByViewBox = O.geometryCalculator.getViewportByViewBox;
        O.getViewportByImage = O.geometryCalculator.getViewportByImage;
        O.getViewportByOriginalResolution = O.geometryCalculator.getViewportByOriginalResolution;
        O.getBibiEvent = O.geometryCalculator.getBibiEvent;
        O.getBibiEventCoord = O.geometryCalculator.getBibiEventCoord;
        O.getCoordInViewport = O.geometryCalculator.getCoordInViewport;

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

        // Note: O.getElementCoord, O.getViewportZooming, O.getViewportBy*, O.getBibiEvent*, O.getCoordInViewport
        // are now handled by GeometryCalculator service


        O.isPointableContent = (Ele) => {
            while(Ele) {
                if(/^(a|audio|video)$/i.test(Ele.tagName)) return true;
                Ele = Ele.parentElement;
            }
            return false;
        };
        
        
        O.stopPropagation = (Eve) => { Eve.stopPropagation(); return false; };

        O.preventDefault  = (Eve) => { Eve.preventDefault();  return false; };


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
