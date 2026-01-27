/**
 * Logger Service
 *
 * Responsibility: Handle all logging, timing records, and error display
 * Dependencies:
 * - bibi (for version info, dev mode, time origin)
 * - userInterface (for error notifications)
 * - eventManager (for error events)
 * - sml (for browser detection)
 */

export default class Logger {
    constructor(bibi, sml) {
        this.bibi = bibi;
        this.sml = sml;
        this.userInterface = null;
        this.eventManager = null;

        this.logLevel = 2;  // default
        this.depth = 1;
        this.normalStyle = '';
        this.boldStyle = '';
        this.timeCard = {};

        // Bind methods that will be exposed
        this.log = this._log.bind(this);
        this.error = this._error.bind(this);
        this.stamp = this._stamp.bind(this);
        this.getTimeLabel = this._getTimeLabel.bind(this);
    }

    /**
     * Set dependencies that will be used by the logger
     * This is called from Operator.initialize() before bibi.heart.js calls log.initialize()
     */
    setDependencies(userInterface, eventManager) {
        this.userInterface = userInterface;
        this.eventManager = eventManager;
    }

    /**
     * Initialize logger with Bibi and URI settings
     * This is called from bibi.heart.js as O.log.initialize(Bibi, U)
     */
    initialize(bibi, uriSettings) {
        if(bibi) this.bibi = bibi;

        // If in iframe, disable logging
        if(parent && parent != window) {
            this.log = () => true;
            return;
        }

        // Configure log level from URI settings
        this.logLevel = uriSettings.hasOwnProperty('log') && typeof (uriSettings['log'] *= 1) == 'number'
            ? uriSettings['log']
            : 2;

        this.depth = 1;
        this.normalStyle = 'font: normal normal 10px/1 Menlo, Consolas, monospace;';
        this.boldStyle = 'font: normal bold   10px/1 Menlo, Consolas, monospace;';

        // Browser-specific log formatting
        this.distill = (this.sml.UA.Trident || this.sml.UA.EdgeHTML) ?
            (logs, styles) => [logs.join(' ').replace(/%c/g, '')] :  // Ignore styles for old IE/Edge
            (logs, styles) => [logs.join(' ')].concat(styles);

        // Expose properties needed by log method
        this.log.Depth = this.depth;
        this.log.Limit = this.logLevel;
        this.log.NStyle = this.normalStyle;
        this.log.BStyle = this.boldStyle;
        this.log.distill = this.distill;
        this.log.log = this._logConsole.bind(this);
    }

    /**
     * Main logging method
     * @param {string} log - Message to log
     * @param {*} a2 - Object to display or tag
     * @param {string} a3 - Tag if a2 is object
     */
    _log(log, a2, a3) {
        let obj = '', tag = '';

        if(a3) {
            obj = a2;
            tag = a3;
        } else if(/^<..>$/.test(a2)) {
            tag = a2;
        } else if(a2) {
            obj = a2;
        }

        // Handle depth changes
        switch(tag) {
            case '<e/>': return console.error(log);
            case '</g>': this.log.Depth--;
        }

        // Check if should log based on depth and limit
        if(
            (log || obj) &&
            (this.log.Depth <= this.log.Limit || tag == '<b:>' || tag == '</b>' || tag == '<*/>')
        ) {
            const time = (this.log.Depth <= 1) ? this.stamp(log) : 0;
            let logs = [], styles = [];

            if(log) {
                switch(tag) {
                    case '<b:>':
                        logs.unshift(`📕`);
                        logs.push('%c' + log);
                        styles.push(this.log.BStyle);
                        logs.push(`%c(v${ this.bibi['version'] })` + (this.bibi.Dev ? ':%cDEV' : ''));
                        styles.push(this.log.NStyle);
                        if(this.bibi.Dev) styles.push(this.log.BStyle);
                        break;
                    case '</b>':
                        logs.unshift(`📖`);
                        logs.push('%c' + log);
                        styles.push(this.log.BStyle);
                        if(this.log.Limit) {
                            logs.push(`%c(${ Math.floor(time / 1000) + '.' + String(time % 1000).padStart(3, 0) }sec)`);
                            styles.push(this.log.NStyle);
                        }
                        break;
                    case '<g:>':
                        logs.unshift(`┌`);
                        logs.push(log);
                        break;
                    case '</g>':
                        logs.unshift(`└`);
                        logs.push(log);
                        break;
                    default:
                        logs.unshift(`-`);
                        logs.push(log);
                }
            }

            // Add depth indentation
            for(let i = this.log.Depth; i > 1; i--) {
                logs.unshift('│');
            }

            logs.unshift('%cBibi:');
            styles.unshift(this.log.NStyle);

            this.log.log('log', logs, styles, obj);
        }

        // Handle depth changes
        switch(tag) {
            case '<g:>': this.log.Depth++;
        }
    }

    /**
     * Internal method to log to console
     * @param {string} method - Console method to use
     * @param {Array} logs - Log messages
     * @param {Array} styles - CSS styles
     * @param {*} obj - Object to display
     */
    _logConsole(method, logs, styles, obj) {
        const args = this.log.distill(logs, styles);
        if(obj) args.push(obj);
        console[method].apply(console, args);
    }

    /**
     * Handle errors
     * @param {Error|string} err - Error to handle
     */
    _error(err) {
        // Clear busy states from HTML element
        const html = document.documentElement;
        if(html) {
            html.classList.remove('busy');
            html.classList.remove('loading');
            html.classList.remove('waiting');
        }

        // Display error notification
        if(this.userInterface && typeof this.userInterface.note == 'function') {
            this.userInterface.note(err, 99999999999, 'ErrorOccured');
        }

        // Log error
        this.log(err, '<e/>');

        // Dispatch error event
        if(this.eventManager) {
            this.eventManager.dispatch('bibi:x_x', typeof err == 'string' ? new Error(err) : err);
        }
    }

    /**
     * Format time from origin
     * @param {number} timeFromOrigin - Milliseconds from time origin
     * @returns {string} Formatted time label (HH:MM:SS.mmm)
     */
    _getTimeLabel(timeFromOrigin = Date.now() - this.bibi.TimeOrigin) {
        return [
            timeFromOrigin / 1000 / 60 / 60,
            timeFromOrigin / 1000 / 60 % 60,
            timeFromOrigin / 1000 % 60
        ].map(val => String(Math.floor(val)).padStart(2, 0)).join(':') + '.' + String(timeFromOrigin % 1000).padStart(3, 0);
    }

    /**
     * Record a timestamp for performance measurement
     * @param {string} what - What is being stamped
     * @param {Object} timeCard - Time card object to record to
     * @returns {number} Time from origin in milliseconds
     */
    _stamp(what, timeCard = this.timeCard) {
        const timeFromOrigin = Date.now() - this.bibi.TimeOrigin;
        const timeLabel = this.getTimeLabel(timeFromOrigin);
        if(!timeCard[timeLabel]) timeCard[timeLabel] = [];
        timeCard[timeLabel].push(what);
        return timeFromOrigin;
    }
}
