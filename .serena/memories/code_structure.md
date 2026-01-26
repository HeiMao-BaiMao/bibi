# Code Structure

## Source Directory Layout

```
__src/
├── bibi/
│   ├── index.html                          # Main HTML file
│   ├── and/
│   │   ├── jo.js                           # Embedding library for using Bibi in other webpages
│   │   └── jo.scss
│   ├── extensions/                         # Extension modules
│   │   ├── analytics.js
│   │   ├── epubcfi.js
│   │   ├── sanitizer.js
│   │   ├── unaccessibilizer.js
│   │   ├── zine.js
│   │   └── extractor/
│   ├── presets/                            # Configuration presets
│   │   └── default.js                      # Main config file
│   ├── resources/
│   │   ├── scripts/
│   │   │   ├── bibi.js                     # Main entry point
│   │   │   ├── bibi.heart.js               # Core initialization & module exports
│   │   │   ├── bibi.book.scss
│   │   │   ├── core/                       # Core module classes
│   │   │   │   ├── Book.js
│   │   │   │   ├── BookLoader.js           # EPUB loading & extraction
│   │   │   │   ├── Compass.js
│   │   │   │   ├── DocSettings.js
│   │   │   │   ├── EventManager.js
│   │   │   │   ├── Extensions.js
│   │   │   │   ├── Messages.js
│   │   │   │   ├── Operator.js             # Utilities & logging
│   │   │   │   ├── Preset.js
│   │   │   │   ├── Reader.js               # Rendering & pagination engine
│   │   │   │   ├── SessionManager.js
│   │   │   │   ├── SettingsManager.js
│   │   │   │   ├── UriSettings.js
│   │   │   │   ├── UserInterface.js
│   │   │   │   └── ui/                     # UI components
│   │   │   └── polyfills/                  # Browser polyfills
│   │   └── styles/                         # SCSS stylesheets
│   └── wardrobe/                           # CSS themes ("dresses")
├── bibi-bookshelf/                         # Default book storage directory
└── bibi-demo/

__dist/                                      # Generated distribution files (DO NOT EDIT)
```

## Core Architecture

### Global Module Instances (exported from bibi.heart.js)

Single-letter globals initialized at startup:

- **E** (EventManager) - Event system
- **S** (SettingsManager) - Configuration
- **L** (BookLoader) - EPUB loading
- **R** (Reader) - Rendering & layout
- **I** (UserInterface) - UI controls
- **B** (Book) - Book data model
- **P** (Preset) - Config loader
- **U** (UriSettings) - URL params
- **D** (DocSettings) - Doc settings
- **O** (Operator) - Utilities
- **M** (Messages) - User messages
- **X** (Extensions) - Extension system

### Initialization Chain

`Bibi.hello()` → `initialize()` → `loadExtensions()` → `ready()` → `getBookData()` → `loadBook()` → `bindBook()` → `openBook()`

## Source to Distribution Mapping

| Source | Distribution |
|--------|--------------|
| `__src/bibi/resources/scripts/*.js` + `.scss` | `__dist/bibi/resources/scripts/bibi.js` |
| `__src/bibi/resources/styles/*.scss` | `__dist/bibi/resources/styles/bibi.css` |
| `__src/bibi/and/jo.js` + `jo.scss` | `__dist/bibi/and/jo.js` |
| `__src/bibi/extensions/**` | `__dist/bibi/extensions/**` |
| `__src/bibi/presets/*.js` | `__dist/bibi/presets/*.js` |
