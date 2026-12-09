// Bloque de «Negocios 2 y 3» para el registro y la edición del negocio:
// empresa o persona natural (con nombres y cédula), y dónde atiende (con zona
// y hasta dónde se desplaza). Controlado: recibe `valor` y `onCambio`.
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {C, Chip, Field} from './ui';
import {ALCANCES_KM, MODALIDADES, TIPOS_PERSONA} from '../../utils/perfilNegocio';

const DatosNegocio = ({valor, onCambio, errores = {}, mostrarErrores = false, bloquearCedula = false, parte = 'todo'}) => {
  const v = valor || {};
  const set = (k, x) => onCambio({...v, [k]: x});
  const err = k => (mostrarErrores ? errores[k] || '' : '');
  const natural = v.tipo_persona === 'natural';
  const domicilio = v.modalidad === 'domicilio' || v.modalidad === 'ambos';

  const persona = (
    <View style={st.bloque}>
      <Text style={st.label}>¿Eres una empresa o una persona natural?</Text>
      <View style={st.fila} accessibilityRole="radiogroup">
        {TIPOS_PERSONA.map(t => (
          <Chip key={t.value} label={t.label} selected={(v.tipo_persona || 'juridica') === t.value} onPress={() => set('tipo_persona', t.value)} />
        ))}
      </View>
      {natural ? (
        <>
          <Text style={st.help}>
            Como persona natural te pediremos una selfie sosteniendo tu cédula. Solo la ve quien revisa tu negocio y se borra 30
            días después de la revisión.
          </Text>
          <Field label="Nombres y apellidos" placeholder="Como aparecen en tu cédula" value={v.nombres || ''}
            onChangeText={x => set('nombres', x)} error={err('nombresPersona')} autoCapitalize="words" />
          <Field label="Cédula" placeholder="V-12345678" value={v.cedula || ''}
            onChangeText={x => set('cedula', x.toUpperCase())} error={err('cedula')} autoCapitalize="characters"
            editable={!bloquearCedula}
            help={bloquearCedula ? 'Tu identidad ya fue verificada. Para cambiar la cédula, escribe a Solvers.' : 'V o E y el número.'} />
        </>
      ) : null}
    </View>
  );

  const modalidad = (
    <View style={st.bloque}>
      <Text style={st.label}>¿Dónde atiendes a tus clientes?</Text>
      <View style={st.fila} accessibilityRole="radiogroup">
        {MODALIDADES.map(m => (
          <Chip key={m.value} label={m.label} selected={(v.modalidad || 'local') === m.value} onPress={() => set('modalidad', m.value)} />
        ))}
      </View>
      {v.modalidad === 'domicilio' ? (
        <Text style={st.help}>Tu dirección no se publica: los conductores verán tu zona y hasta dónde llegas.</Text>
      ) : null}
      {domicilio ? (
        <>
          <Field label="Zona donde atiendes" placeholder="Ciudad o municipio, ej: Baruta" value={v.zona || ''}
            onChangeText={x => set('zona', x)} error={err('zona')} autoCapitalize="words" />
          <Text style={st.label}>¿Hasta dónde te desplazas?</Text>
          <View style={st.fila} accessibilityRole="radiogroup">
            {ALCANCES_KM.map(km => (
              <Chip key={km} label={`${km} km`} selected={Number(v.alcance_km) === km} onPress={() => set('alcance_km', km)} />
            ))}
          </View>
          {err('alcance') ? <Text style={st.err}>{err('alcance')}</Text> : null}
        </>
      ) : null}
    </View>
  );

  if (parte === 'persona') return persona;
  if (parte === 'modalidad') return modalidad;
  return (
    <>
      {persona}
      {modalidad}
    </>
  );
};

const st = StyleSheet.create({
  bloque: {marginBottom: 12},
  label: {fontSize: 15, fontWeight: '700', color: C.navy, marginBottom: 8},
  help: {fontSize: 13, color: C.muted, marginBottom: 10},
  fila: {flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8},
  err: {fontSize: 13, color: C.error, marginTop: -4, marginBottom: 8},
});

export default DatosNegocio;
