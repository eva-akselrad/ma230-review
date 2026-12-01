// Exact rational arithmetic on BigInt, used to check typed answers and build formulas.
const babs = (x) => (x < 0n ? -x : x);
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };

export class Frac {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new Error('division by zero');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static of(x) { return x instanceof Frac ? x : new Frac(x); }
  add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
  neg() { return new Frac(-this.n, this.d); }
  pow(e) {
    e = BigInt(e);
    if (e < 0n) return new Frac(this.d, this.n).pow(-e);
    if (e > 100000n) throw new Error('exponent too large');
    return new Frac(this.n ** e, this.d ** e);
  }
  eq(o) { o = Frac.of(o); return this.n === o.n && this.d === o.d; }
  isInt() { return this.d === 1n; }
  sgn() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
  /** TeX, e.g. \frac{3}{2} or -\frac{1}{2}. */
  tex() {
    if (this.d === 1n) return `${this.n}`;
    return `${this.n < 0n ? '-' : ''}\\frac{${babs(this.n)}}{${this.d}}`;
  }
}

/**
 * Parse and evaluate what a student typed: integers, + - * / ^ ( ), and × · ÷ − as aliases.
 * Returns a Frac or throws. Exponents must be integers.
 */
export function evaluate(src) {
  const s = String(src)
    .replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-')
    .replace(/\*\*/g, '^').replace(/,(?=\d{3}\b)/g, '').replace(/\s+/g, '');
  if (!s) throw new Error('empty');
  let i = 0;
  const peek = () => s[i];
  const eat = (c) => { if (s[i] === c) { i++; return true; } return false; };
  function expr() {
    let v = term();
    for (;;) {
      if (eat('+')) v = v.add(term());
      else if (eat('-')) v = v.sub(term());
      else return v;
    }
  }
  function term() {
    let v = unary();
    for (;;) {
      if (eat('*')) v = v.mul(unary());
      else if (eat('/')) v = v.div(unary());
      else if (peek() === '(') v = v.mul(unary()); // 3(2+1)
      else return v;
    }
  }
  function unary() {
    if (eat('-')) return unary().neg();
    if (eat('+')) return unary();
    return power();
  }
  function power() {
    const base = atom();
    if (eat('^')) {
      const e = unary();
      if (!e.isInt()) throw new Error('non-integer exponent');
      return base.pow(e.n);
    }
    return base;
  }
  function atom() {
    if (eat('(')) { const v = expr(); if (!eat(')')) throw new Error('missing )'); return v; }
    const m = /^\d+/.exec(s.slice(i));
    if (!m) throw new Error(`unexpected "${s[i] ?? 'end'}"`);
    i += m[0].length;
    return new Frac(BigInt(m[0]));
  }
  const v = expr();
  if (i < s.length) throw new Error(`unexpected "${s[i]}"`);
  return v;
}
