# Suggested Commands

## Development
```bash
npm start                    # Start development: build + watch + BrowserSync server at http://localhost:61671/bibi/?book=
npm run develop              # Build development version once (to __dist)
npm run develop+watch        # Build dev + watch for file changes
npm run serve                # Start BrowserSync server only (without building)
```

## Production Build
```bash
npm run build                # Build production version to __dist folder
npm run build+watch          # Build production + watch mode
npm run make:package         # Create distribution zip package in __archives folder
```

## Other
```bash
npm run demo                 # Build with backward compatibility + start server
npm run make:dress-template  # Create new theme template
```

## Important Notes
- All source files are in `__src/` directory
- Built files go to `__dist/` directory
- Never edit files in `__dist` directly - they are generated
- BrowserSync auto-reloads browser during development
- Default dev server: http://localhost:61671/bibi/?book=
