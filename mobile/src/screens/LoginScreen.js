import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, SafeAreaView, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../services/api';
import { colors, styles } from '../styles/theme';

export default function LoginScreen({ navigation }) {
  const [isRegister, setIsRegister] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  async function handleAuth() {
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const body = isRegister
      ? { nome_completo: nome, email_institucional: email.trim(), senha }
      : { email_institucional: email.trim(), senha };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();

      if (!response.ok) {
        return Alert.alert('Atenção', data.error || 'Falha na autenticação');
      }

      await AsyncStorage.setItem('ifconnect_user', JSON.stringify(data));
      navigation.replace('MainApp');
    } catch (error) {
      Alert.alert('Erro de Conexão', 'Não foi possível conectar ao servidor. Verifique o IP em src/services/api.js.');
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={localStyles.centerBox}>
        <View style={localStyles.logoGrid}>
          <View style={[localStyles.dot, { backgroundColor: colors.ifRed, borderRadius: 7 }]} />
          <View style={localStyles.dot} />
          <View style={localStyles.dot} />
          <View style={localStyles.dot} />
          <View style={localStyles.dot} />
          <View style={[localStyles.dot, { backgroundColor: 'transparent' }]} />
          <View style={localStyles.dot} />
          <View style={localStyles.dot} />
          <View style={localStyles.dot} />
        </View>

        <Text style={localStyles.instTitle}>INSTITUTO{'\n'}FEDERAL</Text>
        <Text style={localStyles.instSub}>Maranhão</Text>

        <Text style={localStyles.appTitle}>
          <Text style={styles.brandGreen}>IF</Text>Connect
        </Text>
        <Text style={localStyles.tagline}>Conectando Ideias e Pesquisas do IFMA</Text>

        {isRegister && (
          <TextInput
            style={[styles.pillInput, { width: '100%' }]}
            placeholder="Nome completo"
            value={nome}
            onChangeText={setNome}
          />
        )}

        <TextInput
          style={[styles.pillInput, { width: '100%' }]}
          placeholder="Matrícula ou email acad"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={[styles.pillInput, { width: '100%' }]}
          placeholder="Senha"
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />

        {!isRegister && (
          <TouchableOpacity
            style={{ alignSelf: 'flex-end', marginBottom: 24 }}
            onPress={() => Alert.alert('Contas de Teste', 'Aluno: joao.sousa@acad.ifma.edu.br\nDocente: abilio.coelho@ifma.edu.br\nSenha: 123456')}
          >
            <Text style={{ fontSize: 12, textDecorationLine: 'underline' }}>Esqueci minha senha?</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={[styles.greenButton, { width: '100%', backgroundColor: '#469653' }]} onPress={handleAuth}>
          <Text style={styles.greenButtonText}>{isRegister ? 'Cadastrar' : 'Entrar'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={{ marginTop: 16 }} onPress={() => setIsRegister(!isRegister)}>
          <Text style={{ fontSize: 13 }}>
            {isRegister ? 'Já possui cadastro? ' : 'Ainda não possui cadastro? '}
            <Text style={{ color: colors.ifGreen, fontWeight: '700' }}>
              {isRegister ? 'Entrar' : 'Cadastre-se'}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  logoGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 54, gap: 4, marginBottom: 8 },
  dot: { width: 14, height: 14, backgroundColor: '#19882C', borderRadius: 2 },
  instTitle: { fontSize: 13, fontWeight: '800', textAlign: 'center', lineHeight: 15 },
  instSub: { fontSize: 12, marginBottom: 16 },
  appTitle: { fontSize: 32, fontWeight: '500', marginBottom: 6 },
  tagline: { fontSize: 13, color: '#333', marginBottom: 32 },
});
