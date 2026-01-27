/**
 * PathResolver Service
 *
 * Responsibility: Handle file path resolution and normalization
 * Dependencies:
 * - book (for Path and PathDelimiter properties)
 */

export default class PathResolver {
    constructor(book) {
        this.book = book;

        // Bind methods that will be exposed
        this.getPath = this._getPath.bind(this);
        this.fullPath = this._fullPath.bind(this);
    }

    /**
     * Initialize with book reference
     * This is called after book is loaded if needed
     */
    setBook(book) {
        this.book = book;
    }

    /**
     * Resolve and normalize a path from multiple path segments
     * Can handle absolute URLs or relative paths
     *
     * @param {...string} args - Path segments to join
     * @returns {string} Normalized path
     *
     * @example
     * getPath('a', 'b', 'c') => 'a/b/c'
     * getPath('a/b/../c') => 'a/c'
     * getPath('http://example.com', 'path') => 'http://example.com/path'
     */
    _getPath() {
        let Origin = '', Path = arguments[0];

        // If 2 arguments and second is absolute URL, use it as Path
        if(arguments.length == 2 && /^[\w\d]+:\/\//.test(arguments[1])) {
            Path = arguments[1];
        } else {
            // Otherwise join all arguments with /
            for(let l = arguments.length, i = 1; i < l; i++) {
                Path += '/' + arguments[i];
            }
        }

        // Extract origin if present (e.g., http://example.com)
        Path.replace(/^([a-zA-Z]+:\/\/[^\/]+)?\/*(.*)$/, (M, P1, P2) => {
            Origin = P1;
            Path = P2;
        });

        // Normalize path:
        // - Remove duplicate slashes (except after protocol)
        while(/([^:\/])\/{2,}/.test(Path)) {
            Path = Path.replace(/([^:\/])\/{2,}/g, '$1/');
        }

        // - Remove ./ references
        while(/\/\.\//.test(Path)) {
            Path = Path.replace(/\/\.\//g, '/');
        }

        // - Resolve ../ references
        while(/[^\/]+\/\.\.\//.test(Path)) {
            Path = Path.replace(/[^\/]+\/\.\.\//g, '');
        }

        // - Remove leading ./
        Path = Path.replace(/^(\.\/)+/g, '');

        // Combine origin and path if origin exists
        if(Origin) {
            Path = Origin + '/' + Path;
        }

        return Path;
    }

    /**
     * Get the full absolute path for a file within the book
     *
     * @param {string} filePath - Relative file path within the book
     * @returns {string} Full path combining book path and file path
     *
     * @example
     * // If B.Path = '/book' and B.PathDelimiter = '/'
     * fullPath('chapter1.xhtml') => '/book/chapter1.xhtml'
     */
    _fullPath(filePath) {
        return this.book.Path + this.book.PathDelimiter + filePath;
    }
}
