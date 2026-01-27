/**
 * ContentTypeRegistry Service
 *
 * Responsibility: Map file extensions to MIME types and handle binary file detection
 * Dependencies: None (pure utility class)
 */

export default class ContentTypeRegistry {
    constructor() {
        this.contentTypes = {
            'pdf'     : 'application/pdf',
            'xht(ml)?': 'application/xhtml+xml',
            'xml'     : 'application/xml',
            'aac'     :       'audio/aac',
            'mp3'     :       'audio/mpeg',
            'otf'     :        'font/opentype',
            'ttf'     :        'font/truetype',
            'woff'    :        'font/woff',
            'woff2'   :        'font/woff2',
            'gif'     :       'image/gif',
            'jpe?g'   :       'image/jpeg',
            'png'     :       'image/png',
            'svg'     :       'image/svg+xml',
            'webp'    :       'image/webp',
            'css'     :        'text/css',
            'js'      :        'text/javascript',
            'html?'   :        'text/html',
            'mp4'     :       'video/mp4',
            'webm'    :       'video/webm',
            'ya?ml'   : 'application/x-yaml'
        };
    }

    /**
     * Get MIME type for a given filename
     * @param {string} fileName - The filename to check
     * @returns {string|null} MIME type or null if not found
     */
    getContentType(fileName) {
        for(const ext in this.contentTypes) {
            if(new RegExp('\\.' + ext + '$').test(fileName)) {
                return this.contentTypes[ext];
            }
        }
        return null;
    }

    /**
     * Check if a source file is binary (non-text)
     * @param {Object} source - Source object with Path property
     * @returns {boolean} True if file is binary
     */
    isBinary(source) {
        return /\.(aac|gif|jpe?g|m4[av]|mp[g34]|ogg|[ot]tf|pdf|png|web[mp]|woff2?)$/i.test(source.Path);
    }

    /**
     * Create a Blob URL from content
     * @param {string} dataType - 'Text' or 'Blob'
     * @param {*} content - Content to create blob from
     * @param {string} mimeType - MIME type for the blob
     * @returns {string} Blob URL
     */
    createBlobURL(dataType, content, mimeType) {
        return URL.createObjectURL(
            dataType == 'Text'
                ? new Blob([content], { type: mimeType })
                : content
        );
    }
}
