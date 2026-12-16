# Improvement proposals — personal portfolio

These ideas are proposed improvements, not a record of completed work.

## High priority
- Profile page load and inspect the approximately 5.4 MB source HTML to identify large inline resources or code before changing it.
- Extract reusable styles, scripts and media where appropriate. Serve correctly sized images and lazy-load below-the-fold content; compare Lighthouse and network measurements before and after.
- Check keyboard navigation, focus visibility, semantic headings, image alternatives and reduced-motion behavior.

## Next
- Present selected projects as short case studies: problem, role, implementation, outcome and links to verifiable evidence.
- Add browser smoke tests for navigation, contact links and responsive layouts, plus screenshots for a few stable screen sizes.
- Use subtle GSAP or shader-based interactions only where they support the portfolio and work on mobile devices.

## Optional
Use TypeScript or a static-site generator only if repeated UI or content makes maintenance difficult. A Python image-processing script can automate responsive asset generation.
