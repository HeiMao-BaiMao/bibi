/**
 * CSSManager Service
 *
 * Responsibility: Manipulate and traverse CSS rules in stylesheets
 * Dependencies:
 * - sML (for forEach utility)
 */

export default class CSSManager {
    constructor(sml) {
        this.sml = sml;

        // Bind methods that will be exposed
        this.editCSSRules = this._editCSSRules.bind(this);
        this.editCSSRulesOfStyleSheet = this._editCSSRulesOfStyleSheet.bind(this);
    }

    /**
     * Edit CSS rules in a document's stylesheets
     * Flexible argument order: can pass (function, document) or (document, function)
     *
     * @param {Function|Document} funOrDoc - Function to apply to each rule, or document to search
     * @param {Document|Function} docOrFun - Document to search, or function to apply
     *
     * @example
     * // Apply function to all CSS rules in document
     * editCSSRules(document, (rule) => {
     *   if(rule.selectorText === '.my-class') {
     *     rule.style.color = 'red';
     *   }
     * });
     *
     * // Or with reversed arguments
     * editCSSRules((rule) => { ... }, document);
     */
    _editCSSRules() {
        let Doc, fun;

        // Handle flexible argument order
        if(typeof arguments[0] == 'function') {
            Doc = arguments[1];
            fun = arguments[0];
        } else if(typeof arguments[1] == 'function') {
            Doc = arguments[0];
            fun = arguments[1];
        }

        // Default to document if not provided
        if(!Doc) Doc = document;

        // Validate we have a function
        if(!Doc.styleSheets || typeof fun != 'function') return;

        // Iterate through all stylesheets in the document
        this.sml.forEach(Doc.styleSheets)(StyleSheet =>
            this.editCSSRulesOfStyleSheet(StyleSheet, fun)
        );
    }

    /**
     * Recursively edit CSS rules within a stylesheet
     * Handles nested rules and @import rules
     *
     * @param {CSSStyleSheet} styleSheet - The stylesheet to traverse
     * @param {Function} fun - Function to apply to each CSS rule
     *
     * @example
     * editCSSRulesOfStyleSheet(styleSheet, (rule) => {
     *   console.log(rule.selectorText);
     * });
     */
    _editCSSRulesOfStyleSheet(styleSheet, fun) {
        // Try to access cssRules - may throw security error for cross-origin stylesheets
        try {
            if(!styleSheet.cssRules) return;
        } catch(_) {
            // Cross-origin stylesheet - can't access rules
            return;
        }

        // Iterate through all rules in the stylesheet
        for(let l = styleSheet.cssRules.length, i = 0; i < l; i++) {
            const CSSRule = styleSheet.cssRules[i];

            // Handle different rule types:
            // - Rules with nested rules (e.g., @media, @supports)
            if(CSSRule.cssRules) {
                this.editCSSRulesOfStyleSheet(CSSRule, fun);
            }
            // - @import rules that reference another stylesheet
            else if(CSSRule.styleSheet) {
                this.editCSSRulesOfStyleSheet(CSSRule.styleSheet, fun);
            }
            // - Regular CSS rules (with selectors and styles)
            else {
                fun(CSSRule);
            }
        }
    }
}
