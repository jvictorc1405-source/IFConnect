import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Modal, ScrollView, Alert, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '../services/api';
import { colors, styles } from '../styles/theme';

export default function MuralScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [projetos, setProjetos] = useState([]);
  const [busca, setBusca] = useState('');
  const [selectedProj, setSelectedProj] = useState(null);
  const [pareceres, setPareceres] = useState([]);

  const [motivacao, setMotivacao] = useState('');
  const [decisao, setDecisao] = useState('Adotado');
  const [justificativa, setJustificativa] = useState('');

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [busca])
  );

  async function carregarDados() {
    const stored = await AsyncStorage.getItem('ifconnect_user');
    const parsedUser = JSON.parse(stored);
    setUser(parsedUser);

    const origemFiltro = parsedUser.tipo_perfil === 'Docente' ? 'Aluno' : 'Docente';
    const res = await fetch(`${API_URL}/projects?origem=${origemFiltro}&busca=${encodeURIComponent(busca)}`);
    const data = await res.json();
    setProjetos(data);
  }

  async function abrirModalProjeto(projeto) {
    setSelectedProj(projeto);
    setMotivacao('');
    setJustificativa('');
    const res = await fetch(`${API_URL}/projects/${projeto.id}/evaluations`);
    const data = await res.json();
    setPareceres(data);
  }

  async function handleInscrever() {
    const res = await fetch(`${API_URL}/projects/${selectedProj.id}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aluno_id: user.id, mensagem_motivacao: motivacao }),
    });
    const data = await res.json();
    if (!res.ok) return Alert.alert('Aviso', data.error);

    Alert.alert('Sucesso', 'Inscrição enviada junto com seu Mini-Lattes!');
    setSelectedProj(null);
  }

  async function handleAvaliar() {
    const res = await fetch(`${API_URL}/projects/${selectedProj.id}/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avaliador_id: user.id, decisao, justificativa }),
    });
    const data = await res.json();
    if (!res.ok) return Alert.alert('Campo Obrigatório', data.error);

    Alert.alert('Registrado', decisao === 'Adotado' ? 'Projeto adotado com sucesso!' : 'Parecer com justificativa enviado ao aluno!');
    setSelectedProj(null);
    carregarDados();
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
        <TouchableOpacity onPress={() => Alert.alert('Notificações', 'Nenhuma notificação pendente.')}>
          <Text style={{ fontSize: 22 }}>🔔</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        <View style={styles.sectionBanner}>
          <Text style={styles.sectionBannerText}>Mural Acadêmico</Text>
        </View>

        <TextInput
          style={styles.pillInput}
          placeholder="🔍 Pesquisar projeto ou área..."
          value={busca}
          onChangeText={setBusca}
        />

        <FlatList
          data={projetos}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.projectCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardAuthor}>
                  {item.origem === 'Docente' ? '🖥️ ' : '💡 '}
                  {item.autor_nome}
                </Text>
                <View style={[styles.badge, item.status === 'Necessita Ajustes' && { backgroundColor: '#D97706' }]}>
                  <Text style={styles.badgeText}>{item.status}</Text>
                </View>
              </View>

              <Text style={styles.cardTitle}>
                {item.origem === 'Docente' ? '[VAGA ABERTA] ' : '[Proposta de ideia] '}
                {item.titulo}
              </Text>
              <Text style={styles.cardDesc}>{item.solucao_proposta}</Text>

              <TouchableOpacity style={styles.greenButton} onPress={() => abrirModalProjeto(item)}>
                <Text style={styles.greenButtonText}>Visualizar projeto</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </View>

      <Modal visible={!!selectedProj} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView>
              {selectedProj && (
                <>
                  <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 6 }}>{selectedProj.titulo}</Text>
                  <Text style={{ fontSize: 13, color: colors.textMuted, marginBottom: 10 }}>
                    Autor: {selectedProj.autor_nome} • Área: {selectedProj.area_pesquisa}
                  </Text>
                  <Text style={{ fontSize: 14, marginBottom: 8 }}>
                    <Text style={{ fontWeight: '700' }}>Problema: </Text>{selectedProj.problema}
                  </Text>
                  <Text style={{ fontSize: 14, marginBottom: 12 }}>
                    <Text style={{ fontWeight: '700' }}>Resumo: </Text>{selectedProj.solucao_proposta}
                  </Text>

                  {pareceres.length > 0 && (
                    <View style={{ marginBottom: 12 }}>
                      <Text style={{ fontWeight: '700', marginBottom: 6 }}>Pareceres Docentes:</Text>
                      {pareceres.map((p) => (
                        <View key={p.id} style={{ backgroundColor: '#F3F4F6', padding: 10, borderRadius: 10, marginBottom: 6 }}>
                          <Text style={{ fontWeight: '700', fontSize: 13 }}>{p.avaliador_nome} ({p.decisao}):</Text>
                          <Text style={{ fontSize: 13 }}>{p.justificativa}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {!isDocente && selectedProj.origem === 'Docente' && (
                    <>
                      <Text style={styles.label}>Mensagem de motivação (seu Mini-Lattes será enviado):</Text>
                      <TextInput
                        style={styles.textArea}
                        multiline
                        placeholder="Por que você quer participar deste projeto?"
                        value={motivacao}
                        onChangeText={setMotivacao}
                      />
                      <TouchableOpacity style={styles.greenButton} onPress={handleInscrever}>
                        <Text style={styles.greenButtonText}>Inscrever-se na Equipe</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {isDocente && selectedProj.origem === 'Aluno' && (
                    <>
                      <Text style={[styles.label, { marginTop: 8 }]}>Decisão Docente:</Text>
                      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
                        {['Adotado', 'Necessita Ajustes', 'Inviavel'].map((op) => (
                          <TouchableOpacity
                            key={op}
                            onPress={() => setDecisao(op)}
                            style={{
                              flex: 1,
                              padding: 8,
                              borderRadius: 12,
                              backgroundColor: decisao === op ? colors.ifGreen : colors.cardGray,
                              alignItems: 'center',
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '700', color: decisao === op ? '#FFF' : '#111' }}>{op}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <Text style={styles.label}>Justificativa Obrigatória:</Text>
                      <TextInput
                        style={styles.textArea}
                        multiline
                        placeholder="Explique se a ideia é viável ou o que o aluno precisa ajustar..."
                        value={justificativa}
                        onChangeText={setJustificativa}
                      />
                      <TouchableOpacity style={styles.greenButton} onPress={handleAvaliar}>
                        <Text style={styles.greenButtonText}>Enviar Avaliação</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  <TouchableOpacity style={styles.darkButton} onPress={() => setSelectedProj(null)}>
                    <Text style={styles.darkButtonText}>Fechar</Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
