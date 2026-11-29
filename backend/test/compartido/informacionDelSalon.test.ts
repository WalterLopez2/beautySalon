import { describe, expect, it } from 'vitest';
import { prepararInformacion, type InformacionDelSalon } from '../../src/compartido/dominio/informacionDelSalon';
import { DatosInvalidos } from '../../src/compartido/errores';

const informacion: InformacionDelSalon = {
  nombre: 'Salon de prueba',
  marca: null,
  eslogan: null,
  descripcion: null,
  telefono: '+504 9999-0000',
  esencia: null,
  direccion: null,
  instagram: null,
  facebook: null,
  tiktok: null,
};

describe('informacion del salon', () => {
  it('guarda el WhatsApp en el mismo formato que el resto de telefonos', () => {
    expect(prepararInformacion(informacion).telefono).toBe('99990000');
  });

  it('el telefono es opcional', () => {
    expect(prepararInformacion({ ...informacion, telefono: null }).telefono).toBeNull();
  });

  it('rechaza un telefono invalido', () => {
    expect(() => prepararInformacion({ ...informacion, telefono: '123' })).toThrow(DatosInvalidos);
  });
});

describe('redes sociales del salon', () => {
  it('guarda solo el usuario: el @ que escribe la duena se quita', () => {
    // Arrange
    const conRedes = { ...informacion, instagram: '@salon.delmy', facebook: 'SalonDelmy', tiktok: '@salon_delmy' };

    // Act
    const preparada = prepararInformacion(conRedes);

    // Assert
    expect(preparada.instagram).toBe('salon.delmy');
    expect(preparada.facebook).toBe('SalonDelmy');
    expect(preparada.tiktok).toBe('salon_delmy');
  });

  it('las redes son opcionales', () => {
    expect(prepararInformacion(informacion).instagram).toBeNull();
  });

  // Un enlace guardado como "usuario" llevaria a las clientas a otro sitio.
  it.each(['https://sitio-falso.com', 'javascript:alert(1)', 'salon delmy', '@', 'salon/delmy'])(
    'rechaza %s: solo letras, numeros, punto y guion bajo',
    (usuario) => {
      expect(() => prepararInformacion({ ...informacion, instagram: usuario })).toThrow(DatosInvalidos);
    },
  );

  it('respeta el largo maximo de cada red (sin contar el @)', () => {
    expect(prepararInformacion({ ...informacion, tiktok: `@${'a'.repeat(24)}` }).tiktok).toHaveLength(24);
    expect(() => prepararInformacion({ ...informacion, tiktok: 'a'.repeat(25) })).toThrow(DatosInvalidos);
    expect(() => prepararInformacion({ ...informacion, instagram: 'a'.repeat(31) })).toThrow(DatosInvalidos);
    expect(() => prepararInformacion({ ...informacion, facebook: 'a'.repeat(51) })).toThrow(DatosInvalidos);
  });
});
