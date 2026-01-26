# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Bibi is an EPUB reader that runs in web browsers. It's a JavaScript-based EPUB 3+ and EPUB 2 reading system that allows users to publish EPUB books on the web with a full-featured viewer. It supports both reflowable and fixed-layout books in various languages.

## Tech Stack

- **Language**: JavaScript (ES6+)
- **Build System**: Webpack 5 + Gulp
- **Styling**: SCSS (Sass)
- **Core Dependencies**:
  - sML.js (custom DOM library)
  - JSZip (EPUB archive handling)
  - DOMPurify (sanitization)
  - bibi-zip-loader (progressive loading)
- **Development Server**: BrowserSync (port 61671)

## Build Commands

Development:
```bash
npm start                    # Build dev version + watch mode + BrowserSync server at http://localhost:61671/bibi/?book=
npm run develop              # Build development version once
npm run develop+watch        # Build dev version + watch for changes
```

Production:
```bash
npm run build                # Build production version to __dist folder
npm run build+watch          # Build production + watch mode
```

Other:
```bash
npm run make:package         # Create distribution zip in __archives folder
npm run demo                 # Build with backward compatibility + start server
npm run serve                # Start BrowserSync server only
```

Note: Files in `__dist` are generated. Always edit source files in `__src` instead.

## Architecture

### Source → Distribution Mapping

| Distribution | Source |
|--------------|--------|
| `__dist/bibi/resources/scripts/bibi.js` | `__src/bibi/resources/scripts/*.js` + `__src/bibi/resources/scripts/bibi.book.scss` |
| `__dist/bibi/resources/styles/bibi.css` | `__src/bibi/resources/styles/*.scss` |
| `__dist/bibi/and/jo.js` | `__src/bibi/and/jo.js` + `__src/bibi/and/jo.scss` |
| `__dist/bibi/extensions/**` | `__src/bibi/extensions/**` |
| `__dist/bibi/presets/*.js` | `__src/bibi/presets/*.js` |

### Core Modules (in bibi.heart.js)

The application is built around single-letter global instances:

- **E** (EventManager) - Event handling system
- **S** (SettingsManager) - Configuration management
- **L** (BookLoader) - Loads and extracts EPUB files
- **R** (Reader) - Handles book rendering, pagination, and layout
- **I** (UserInterface) - UI components and controls
- **B** (Book) - Book data model and metadata
- **P** (Preset) - Preset configuration loader
- **U** (UriSettings) - URL parameter handling
- **D** (DocSettings) - Document-level settings
- **O** (Operator) - Utility operations and logging
- **M** (Messages) - User messaging system
- **X** (Extensions) - Extension loader and manager

### Initialization Flow

1. `bibi.js` loads polyfills if needed
2. `Bibi.hello()` starts initialization chain:
   - `initialize()` - Setup environment, DOM, modules
   - `loadExtensions()` - Load extension scripts
   - `ready()` - Prepare for book loading
   - `getBookData()` - Parse book source
   - `loadBook()` - Load EPUB structure
   - `bindBook()` - Bind book to reader
   - `openBook()` - Display book

### Key Directories

- `__src/bibi/resources/scripts/core/` - Core module classes (Reader, BookLoader, UserInterface, etc.)
- `__src/bibi/resources/scripts/core/ui/` - UI components
- `__src/bibi/extensions/` - Extensions (analytics, epubcfi, sanitizer, etc.)
- `__src/bibi/presets/` - Configuration presets
- `__src/bibi/wardrobe/` - CSS themes ("dresses")
- `__src/bibi/and/jo.js` - Embedding library for including Bibi in other webpages

### Extensions System

Extensions are loaded via the `extensions` array in preset files. Each extension:
- Has a `src` path relative to the preset file
- Must define an `id` in the extension file
- Can hook into the initialization lifecycle via events

### Configuration

Main config file: `__src/bibi/presets/default.js`

Key settings:
- `bookshelf` - Path to EPUB storage directory
- `reader-view-mode` - "paged", "horizontal", or "vertical"
- UI toggles (menubar, arrows, slider, etc.)
- Extension loading

## Development Notes

- Always edit source files in `__src`, never in `__dist`
- The build system uses webpack for JS bundling and Sass compilation
- Development builds include source maps; production builds are minified
- BrowserSync auto-reloads on file changes during development
- The project uses a custom DOM library (sML.js) instead of jQuery

## Polyfills

The reader includes polyfills for older browsers:
- TextDecoder/TextEncoder
- IntersectionObserver
- Promise
- Array.prototype.includes
- Object.assign
- Custom events
- And others (see dependencies in package.json)

## Wardrobe (Theming)

CSS themes are in `__src/bibi/wardrobe/`. Documentation for creating custom "dresses" is in `__src/bibi/wardrobe/README-Dress_ja/` (currently Japanese only).

## URL Structure

Books are accessed via query parameters:
- `bibi/?book=BOOKNAME` - Unzipped EPUB folder
- `bibi/?book=BOOKNAME.epub` - Zipped EPUB file

Books are stored in the `bibi-bookshelf` directory by default (configurable).
