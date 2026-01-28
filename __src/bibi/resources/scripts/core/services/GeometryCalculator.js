/**
 * GeometryCalculator Service
 *
 * Responsibility: Calculate coordinates, viewport dimensions, and element positions
 * - Element coordinate calculation
 * - Event coordinate extraction and transformation
 * - Viewport parsing (meta content, viewBox, image, resolution)
 * - Coordinate transformation between documents and viewport
 *
 * Dependencies:
 * - reader (for Main element and item coordinates)
 * - userInterface (for Loupe transformation)
 * - settings (for flipper-width and item-padding values)
 * - body (for scroll position)
 */

export default class GeometryCalculator {
    constructor(reader, userInterface, settings, body) {
        this.reader = reader;
        this.userInterface = userInterface;
        this.settings = settings;
        this.body = body;

        // Bind methods that will be exposed
        this.getElementCoord = this._getElementCoord.bind(this);
        this.getViewportZooming = this._getViewportZooming.bind(this);
        this.getViewportByMetaContent = this._getViewportByMetaContent.bind(this);
        this.getViewportByViewBox = this._getViewportByViewBox.bind(this);
        this.getViewportByImage = this._getViewportByImage.bind(this);
        this.getViewportByOriginalResolution = this._getViewportByOriginalResolution.bind(this);
        this.getBibiEvent = this._getBibiEvent.bind(this);
        this.getBibiEventCoord = this._getBibiEventCoord.bind(this);
        this.getCoordInViewport = this._getCoordInViewport.bind(this);
    }

    /**
     * Get element coordinates relative to optional parent
     * @param {Element} Ele - Element to get coordinates for
     * @param {Element} OPa - Optional parent element
     * @returns {Object} Coordinate object with X and Y properties
     */
    _getElementCoord(Ele, OPa) {
        const Coord = { X: Ele.offsetLeft, Y: Ele.offsetTop };
        OPa = OPa && OPa.tagName ? OPa : null;
        while(Ele.offsetParent != OPa) Ele = Ele.offsetParent, Coord.X += Ele.offsetLeft, Coord.Y += Ele.offsetTop;
        return Coord;
    }

    /**
     * Get viewport zooming ratio
     * @returns {number} Zoom ratio (body clientWidth / window innerWidth)
     */
    _getViewportZooming() {
        return document.body.clientWidth / window.innerWidth;
    }

    /**
     * Parse viewport from meta content string (e.g., "width=1200, height=800")
     * @param {string} Str - Meta content string
     * @returns {Object|null} Viewport object with Width and Height, or null
     */
    _getViewportByMetaContent(Str) {
        if(typeof Str == 'string' && /width/.test(Str) && /height/.test(Str)) {
            Str = Str.replace(/\s+/g, '');
            const W = Str.replace( /^.*?width=(\d+).*$/, '$1') * 1;
            const H = Str.replace(/^.*?height=(\d+).*$/, '$1') * 1;
            if(!isNaN(W) && !isNaN(H)) return { Width: W, Height: H };
        }
        return null;
    }

    /**
     * Parse viewport from SVG viewBox attribute (e.g., "0 0 1200 800")
     * @param {string} Str - ViewBox attribute value
     * @returns {Object|null} Viewport object with Width and Height, or null
     */
    _getViewportByViewBox(Str) {
        if(typeof Str == 'string') {
            const XYWH = Str.replace(/^\s+/, '').replace(/\s+$/, '').split(/\s+/);
            if(XYWH.length == 4) {
                const W = XYWH[2] * 1;// - XYWH[0] * 1;
                const H = XYWH[3] * 1;// - XYWH[1] * 1;
                if(!isNaN(W) && !isNaN(H)) return { Width: W, Height: H };
            }
        }
        return null;
    }

    /**
     * Get viewport from image element dimensions
     * @param {HTMLImageElement} Img - Image element
     * @returns {Object|null} Viewport object with Width and Height, or null
     */
    _getViewportByImage(Img) {
        if(Img && /^img$/i.test(Img.tagName)) {
            const ImageStyle = getComputedStyle(Img);
            return { Width: parseInt(ImageStyle.width), Height: parseInt(ImageStyle.height) };
        }
        return null;
    }

    /**
     * Parse viewport from original resolution string (e.g., "1200x800")
     * @param {string} Str - Resolution string
     * @returns {Object|null} Viewport object with Width and Height, or null
     */
    _getViewportByOriginalResolution(Str) {
        if(typeof Str == 'string') {
            const WH = Str.replace(/\s+/, '').split('x');
            if(WH.length == 2) {
                const W = WH[0] * 1;
                const H = WH[1] * 1;
                if(!isNaN(W) && !isNaN(H)) return { Width: W, Height: H };
            }
        }
        return null;
    }

    /**
     * Create Bibi event object with coordinates, ratios, and division info
     * @param {Event} Eve - DOM event
     * @returns {Object} Bibi event object with Target, Coord, Ratio, and Division
     */
    _getBibiEvent(Eve) {
        if(!Eve) return {};
        const Coord = this.getBibiEventCoord(Eve);
        const FlipperWidth = this.settings['flipper-width'];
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
    }

    /**
     * Extract and transform coordinates from DOM event
     * @param {Event} Eve - DOM event (mouse or touch)
     * @returns {Object} Coordinate object with X and Y properties
     */
    _getBibiEventCoord(Eve) {
        let Coord = { X: 0, Y: 0 };
        if(/^touch/.test(Eve.type)) {
            Coord.X = Eve.changedTouches[0].pageX;
            Coord.Y = Eve.changedTouches[0].pageY;
        } else {
            Coord.X = Eve.pageX;
            Coord.Y = Eve.pageY;
        }
        Coord = this.getCoordInViewport(Coord, Eve.target.ownerDocument);/*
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
    }

    /**
     * Transform coordinates from document space to viewport space
     * Handles both parent document and child document (EPUB item) coordinates
     * Accounts for scrolling, scaling, and transformation (Loupe)
     *
     * @param {Object} Coord - Coordinate object with X and Y
     * @param {Document} Doc - Document the coordinate is relative to
     * @returns {Object} Transformed coordinate in viewport space
     */
    _getCoordInViewport(Coord, Doc) {
        if(Doc == document) {
            Coord.X -= this.body.scrollLeft;
            Coord.Y -= this.body.scrollTop;
        } else {
            const Main = this.reader.Main;
            const MainTransformation = this.userInterface.Loupe.CurrentTransformation || { Scale: 1, TranslateX: 0, TranslateY: 0 };
            const MainScale = MainTransformation.Scale;
            const MainTransformOriginX_InMain = Main.offsetWidth  / 2;
            const MainTransformOriginY_InMain = Main.offsetHeight / 2;
            const MainTranslationX = MainTransformation.TranslateX;
            const MainTranslationY = MainTransformation.TranslateY;
            const Item = Doc.documentElement.Item;
            const ItemScale = Item.Scale;
            const ItemCoordInMain = this.getElementCoord(Item, Main);
            if(Item['rendition:layout'] != 'pre-paginated' && !Item.Outsourcing) ItemCoordInMain.X += this.settings['item-padding-left'], ItemCoordInMain.Y += this.settings['item-padding-top'];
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
    }
}
