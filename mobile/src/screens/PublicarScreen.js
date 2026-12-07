import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { API_URL } from '../services/api';
import { styles } from '../styles/theme';

export default function PublicarScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [area, setArea] = useState('');
  const [problema, setProblema] = useState('');
  const [resumo, setResumo] = useState('');
  const [anexoNome, setAnexoNome] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('ifconnect_user').then((u) => setUser(JSON.parse(u)));
  }, []);

  async function escolherArquivo() {
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/msword'] });
    if (!result.canceled && result.assets?.length > 0) {
      setAnexoNome(result.assets[0].name);
    }
  }

  async function handlePublicar() {
    if (!titulo || !area || !resumo) {
      return Alert.alert('Campos vazios', 'Preencha título, área e resumo.');
    }

    const isDocente = user.tipo_perfil === 'Docente';
    const response = await fetch(`${API_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        autor_id: user.id,
        origem: isDocente ? 'Docente' : 'Aluno',
        titulo,
        area_pesquisa: area,
        problema: problema || resumo,
        solucao_proposta: resumo,
        anexo_nome: anexoNome,
      }),
    });

    if (response.ok) {
      Alert.alert('Sucesso', 'Publicação realizada com sucesso!');
      setTitulo('');
      setArea('');
      setProblema('');
      setResumo('');
      setAnexoNome('');
      navigation.navigate('Mural');
    }
  }

  const isDocente = user?.tipo_perfil === 'Docente';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => navigation.navigate('Perfil')}>
          <Text style={{ fontSize: 22 }}>👤</Text>
        </TouchableOpacity>
        <Text style={styles.brandText}>
          <Text style={styles.brandGreen}>IF</Text>Connect
        </Text>
        <Text style={{ fontSize: 22 }}>🔔</Text>
      </View>

      <ScrollView style={styles.container}>
        <View style={styles.sectionBanner}>
          <Text style={styles.sectionBannerText}>{isDocente ? 'Nova pesquisa' : 'Nova publicação'}</Text>
        </View>

        <Text style={{ fontSize: 16, fontWeight: '500', marginBottom: 14 }}>
          {isDocente ? 'Buscar por orientandos' : 'Propor ideia'}
        </Text>

        <Text style={styles.label}>{isDocente ? 'Proposta de projeto' : 'Título'}</Text>
        <TextInput style={styles.pillInput} value={titulo} onChangeText={setTitulo} />

        <Text style={styles.label}>{isDocente ? 'Área de atuação' : 'Área de pesquisa'}</Text>
        <TextInput style={styles.pillInput} value={area} onChangeText={setArea} />

        <Text style={styles.label}>Problema identificado</Text>
        <TextInput style={styles.pillInput} value={problema} onChangeText={setProblema} placeholder="Qual problema esse projeto resolve?" />

        <Text style={styles.label}>{isDocente ? 'Resumo da proposta' : 'Resumo'}</Text>
        <TextInput style={styles.textArea} multiline value={resumo} onChangeText={setResumo} />

        <Text style={styles.label}>{isDocente ? 'Anexar projeto' : 'Anexar pré-projeto'}</Text>
        <TouchableOpacity style={[styles.pillInput, { flexDirection: 'row', alignItems: 'center' }]} onPress={escolherArquivo}>
          <Text style={{ fontSize: 16, marginRight: 8 }}>📄</Text>
          <Text>{anexoNome || 'Arquivo'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.greenButton} onPress={handlePublicar}>
          <Text style={styles.greenButtonText}>{isDocente ? 'Submeter proposta' : 'Publicar'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
