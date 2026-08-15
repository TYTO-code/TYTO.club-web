/**
 * Avaliador de expressões matemáticas: parser recursivo-descendente próprio
 * (sem `eval`/`Function`, por segurança). Suporta +,-,*,/,^,%, parênteses,
 * unário, funções (sin/cos/tan/asin/acos/atan/sqrt/log/ln/exp/abs/floor/
 * ceil/round), constantes (pi, e) e uma variável livre `x` (usada pelo
 * gráfico de função e pelas ferramentas de cálculo numérico).
 */

type TokenType = 'num' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma';
interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sqrt: Math.sqrt, cbrt: Math.cbrt,
  log: Math.log10, ln: Math.log, log2: Math.log2,
  exp: Math.exp, abs: Math.abs,
  floor: Math.floor, ceil: Math.ceil, round: Math.round,
  min: Math.min, max: Math.max,
};

const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const src = input.trim();

  while (i < src.length) {
    const char = src[i];
    if (/\s/.test(char)) { i++; continue; }
    if (/[0-9.]/.test(char)) {
      let num = '';
      while (i < src.length && /[0-9.]/.test(src[i])) { num += src[i]; i++; }
      tokens.push({ type: 'num', value: num });
      continue;
    }
    if (/[a-zA-Z]/.test(char)) {
      let ident = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) { ident += src[i]; i++; }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    if (char === '(') { tokens.push({ type: 'lparen', value: char }); i++; continue; }
    if (char === ')') { tokens.push({ type: 'rparen', value: char }); i++; continue; }
    if (char === ',') { tokens.push({ type: 'comma', value: char }); i++; continue; }
    if ('+-*/^%'.includes(char)) { tokens.push({ type: 'op', value: char }); i++; continue; }
    throw new Error(`Caractere inesperado: "${char}"`);
  }

  return tokens;
}

class Parser {
  private tokens: Token[];
  private pos = 0;
  private vars: Record<string, number>;

  constructor(tokens: Token[], vars: Record<string, number>) {
    this.tokens = tokens;
    this.vars = vars;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(type?: TokenType): Token {
    const token = this.tokens[this.pos];
    if (!token) throw new Error('Expressão incompleta.');
    if (type && token.type !== type) throw new Error(`Esperado "${type}" mas veio "${token.value}".`);
    this.pos++;
    return token;
  }

  parse(): number {
    const result = this.parseExpression();
    if (this.pos < this.tokens.length) throw new Error(`Token inesperado: "${this.peek()?.value}"`);
    return result;
  }

  private parseExpression(): number {
    let value = this.parseTerm();
    while (this.peek()?.type === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      const rhs = this.parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  }

  private parseTerm(): number {
    let value = this.parseUnary();
    while (this.peek()?.type === 'op' && (this.peek()?.value === '*' || this.peek()?.value === '/' || this.peek()?.value === '%')) {
      const op = this.consume().value;
      const rhs = this.parseUnary();
      if (op === '*') value *= rhs;
      else if (op === '/') value /= rhs;
      else value %= rhs;
    }
    return value;
  }

  private parseUnary(): number {
    if (this.peek()?.type === 'op' && this.peek()?.value === '-') {
      this.consume();
      return -this.parseUnary();
    }
    if (this.peek()?.type === 'op' && this.peek()?.value === '+') {
      this.consume();
      return this.parseUnary();
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parseAtom();
    if (this.peek()?.type === 'op' && this.peek()?.value === '^') {
      this.consume();
      const exponent = this.parseUnary();
      return Math.pow(base, exponent);
    }
    return base;
  }

  private parseAtom(): number {
    const token = this.peek();
    if (!token) throw new Error('Expressão incompleta.');

    if (token.type === 'num') {
      this.consume();
      return parseFloat(token.value);
    }

    if (token.type === 'lparen') {
      this.consume('lparen');
      const value = this.parseExpression();
      this.consume('rparen');
      return value;
    }

    if (token.type === 'ident') {
      this.consume('ident');
      const name = token.value.toLowerCase();

      if (this.peek()?.type === 'lparen') {
        this.consume('lparen');
        const args: number[] = [this.parseExpression()];
        while (this.peek()?.type === 'comma') {
          this.consume('comma');
          args.push(this.parseExpression());
        }
        this.consume('rparen');

        const fn = FUNCTIONS[name];
        if (!fn) throw new Error(`Função desconhecida: "${name}"`);
        return fn(...args);
      }

      if (name in this.vars) return this.vars[name];
      if (name in CONSTANTS) return CONSTANTS[name];
      throw new Error(`Símbolo desconhecido: "${name}"`);
    }

    throw new Error(`Token inesperado: "${token.value}"`);
  }
}

export function evaluateExpression(expression: string, vars: Record<string, number> = {}): number {
  const tokens = tokenize(expression);
  return new Parser(tokens, vars).parse();
}

export function safeEvaluate(expression: string, vars: Record<string, number> = {}): { value: number | null; error: string | null } {
  try {
    const value = evaluateExpression(expression, vars);
    if (Number.isNaN(value)) return { value: null, error: 'Resultado indefinido (NaN).' };
    return { value, error: null };
  } catch (error) {
    return { value: null, error: error instanceof Error ? error.message : 'Expressão inválida.' };
  }
}
