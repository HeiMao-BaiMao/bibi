# Task Completion Checklist

## After Making Code Changes

### 1. Verify Build
```bash
npm run build
```
- Ensure build completes without errors
- Check that changes appear in `__dist` folder

### 2. Test in Browser
```bash
npm start
```
- Open http://localhost:61671/bibi/?book=
- Test with sample EPUB files in `bibi-bookshelf/__samples`
- Verify changes work as expected
- Check browser console for errors

### 3. File Editing Rules
- **Never edit files in `__dist` directly** - they are auto-generated
- Always edit source files in `__src`
- If you modified SCSS, check compiled CSS output
- If you modified JS modules, check bundled `bibi.js`

### 4. Configuration Changes
If you modified preset files:
- Verify settings are correctly formatted
- Check for typos in property names
- Test with different device/browser settings

### 5. Extension Development
If you added/modified extensions:
- Verify extension is registered in preset configuration
- Test extension loading and initialization
- Check for conflicts with other extensions

### 6. Cross-Browser Testing (if applicable)
- Test on different browsers (Chrome, Firefox, Safari, Edge)
- Test on mobile devices (iOS, Android) if UI-related

### 7. Production Build (before release)
```bash
npm run make:package
```
- Verify package creation succeeds
- Check archive in `__archives` folder
- Test the packaged version

## No Testing Framework

This project does not include automated tests. All testing is manual through browser testing.
