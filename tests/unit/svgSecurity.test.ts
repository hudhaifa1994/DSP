import { describe,it,expect } from 'vitest';
import { sanitizeSvg } from '../../src/design-engine/svgSecurity';
describe('SVG import sanitizer',()=>{
 it('removes scripts, handlers and remote hrefs',()=>{const safe=sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><image href="https://bad.test/x.png"/><rect width="10" height="10" onclick="x()"/></svg>');expect(safe).not.toContain('<script');expect(safe).not.toContain('onload');expect(safe).not.toContain('onclick');expect(safe).not.toContain('https://bad.test')});
 it('rejects non-SVG and oversized input',()=>{expect(()=>sanitizeSvg('<html/>')).toThrow();expect(()=>sanitizeSvg('x'.repeat(5_000_001))).toThrow()});
});
