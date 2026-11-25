import {
  MAX_TITLE_BYTES,
  utf8ByteLength,
  validateDescription,
  validateTitle,
} from '../src/utils/taskValidation';

describe('utf8ByteLength', () => {
  it('cuenta bytes, no caracteres', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('á')).toBe(2);
    expect(utf8ByteLength('😀')).toBe(4);
  });
});

describe('validateTitle', () => {
  it('rechaza un título vacío o solo con espacios', () => {
    expect(validateTitle('')).not.toBeNull();
    expect(validateTitle('    ')).not.toBeNull();
  });

  it('acepta un título normal', () => {
    expect(validateTitle('  Prueba de integración  ')).toBeNull();
  });

  it('respeta el límite de 200 bytes UTF-8', () => {
    expect(validateTitle('a'.repeat(MAX_TITLE_BYTES))).toBeNull();
    expect(validateTitle('a'.repeat(MAX_TITLE_BYTES + 1))).not.toBeNull();
    // 101 letras con tilde = 202 bytes aunque sean 101 caracteres
    expect(validateTitle('á'.repeat(101))).not.toBeNull();
  });
});

describe('validateDescription', () => {
  it('permite vacío y rechaza más de 10000 bytes', () => {
    expect(validateDescription('')).toBeNull();
    expect(validateDescription('x'.repeat(10000))).toBeNull();
    expect(validateDescription('x'.repeat(10001))).not.toBeNull();
  });
});
