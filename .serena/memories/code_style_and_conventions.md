# Code Style and Conventions

## Language & Style

- **ES6+ JavaScript** with modern syntax (arrow functions, classes, template literals, etc.)
- Uses **sML.js** custom DOM library instead of jQuery
- **SCSS** for styling with imports and nesting

## Naming Conventions

### Variables & Properties
- **PascalCase** for major objects and constructors: `BookLoader`, `Reader`, `UserInterface`
- **camelCase** for methods and properties: `initialize`, `loadBook`, `focusOn`
- **UPPERCASE** for constants: `BibiEventRE`, `ErrorMessages`

### Global Module Instances
Single uppercase letters for core module instances (defined in bibi.heart.js):
- `E`, `S`, `L`, `R`, `I`, `B`, `P`, `U`, `D`, `O`, `M`, `X`

### File Naming
- **PascalCase** for class files: `BookLoader.js`, `EventManager.js`
- **lowercase with dashes** for other files: `bibi.heart.js`, `default.js`
- **UPPERCASE** for readme files: `README.md`

## Code Organization

### Module Pattern
- Core modules are ES6 classes in separate files
- Exported from `bibi.heart.js` as instantiated singletons
- Classes have an `initialize()` method called during app bootstrap

### Initialization
- Dependencies are injected via `initialize()` method parameters
- Modules store references to other modules as instance properties
- Circular dependencies are resolved through initialization order

### Comments
- Banner comments at top of files with project metadata
- Inline comments for complex logic
- Section dividers use `//==...==` and `//--...--` patterns

## Webpack & Build

- Webpack handles module bundling
- SCSS compiled inline or to separate CSS files
- Version string (`____Bibi-Version____`) replaced at build time
- Development builds include source maps

## Extensions

Extensions follow this pattern:
- Loaded via configuration in preset files
- Must define an `id` property
- Can hook into lifecycle events via EventManager
- Stored in `__src/bibi/extensions/`

## Settings

- Settings defined in preset files (JS objects)
- Support device-specific values: `"yes"`, `"no"`, `"desktop"`, `"mobile"`
- Settings verified through SettingsManager type system
