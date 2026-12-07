import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Modal, Alert, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '../services/api';
import { colors, styles } from '../styles/theme';

export default function PerfilScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [curriculo, setCurriculo] = useState(null);
  const [habilidades, setHabilidades] = useState([]);
  const [meusProjetos, setMeusProjetos] = useState([]);
  const [adotados, setAdotados] = useState([]);

  const [modalCurriculo, setModalCurriculo] = useState(false);
  const [inscritosModal, setInscritosModal] = useState(null);

  const [curso, setCurso] = useState('');
  const [periodo, setPeriodo] = useState('');
  const [horas, setHoras] = useState('10');
  const [tagsTexto, setTagsTexto] = useState('');
  const [bio, setBio] = useState('');
  const [lattes, setLattes] = useState('');
  const [github, setGithub] = useState('');

  useFocusEffect(
    useCallback(() => {
      carregarPerfil();
    }, [])
  );

  async function carregarPerfil() {
    const stored = await AsyncStorage.getItem('ifconnect_user');
    const u = JSON.parse(stored);
    setUser(u);

    const projRes = await fetch(`${API_URL}/projects`);
    const todos = await projRes.json();
    setMeusProjetos(todos.filter((p) => p.autor_id === u.id));
    setAdotados(todos.filter((p) => p.origem === 'Aluno' && p.orientador_id === u.id));

    if (u.tipo_perfil !== 'Docente') {
      const res = await fetch(`${API_URL}/profiles/student/${u.id}`);
      const data = await res.json();
      setCurriculo(data.curriculo);
      setHabilidades(data.habilidades);

      if (data.curriculo) {
        setCurso(data.curriculo.curso || '');
        setPeriodo(data.curriculo.periodo_ou_ano || '');
        setHoras(String(data.curriculo.disponibilidade_horas || 10));
        setBio(data.curriculo.resumo_biografia || '');
        setLattes(data.curriculo.link_lattes || '');
        setGithub(data.curriculo.link_github_portfolio || '');
      }
      setTagsTexto(data.habilidades.map((h) => h.nome).join(', '));
    }
  }

  async function salvarMiniLattes() {
    await fetch(`${API_URL}/profiles/student/curriculum/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        curso,
        nivel_ensino: 'Graduacao',
        periodo_ou_ano: periodo,
        disponibilidade_horas: parseInt(horas) || 10,
        resumo_biografia: bio,
        link_lattes: lattes,
        link_github_portfolio: github,
        habilidades: tagsTexto.split(','),
      }),
    });
    Alert.alert('Sucesso', 'Mini-Lattes atualizado!');
    setModalCurriculo(false);
    carregarPerfil();
  }

  async function verInscritos(projeto) {
    const res = await fetch(`${API_URL}/projects/${projeto.id}/applications`);
    const lista = await res.json();
    setInscritosModal({ projeto, lista });
  }

  async function decidirCandidato(appId, status_selecao) {
    await fetch(`${API_URL}/applications/${appId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status_selecao }),
    });
    verInscritos(inscritosModal.projeto);
  }

  async function sair() {
    await AsyncStorage.removeItem('ifconnect_user');
    navigation.replace('Login');
  }

  const isDocente = user?.tipo_perfil === 'Docente';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topbar}>
        <Text style={{ fontSize: 22 }}>👤</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Mural')}>
          <Text style={styles.brandText}>
            <Text style={styles.brandGreen}>IF</Text>Connect
          </Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 22 }}>🔔</Text>
      </View>

      <ScrollView style={styles.container}>
        <Text style={{ fontSize: 22, textAlign: 'center', marginTop: 14, fontWeight: '500' }}>Meu Perfil</Text>

        <View style={{ alignItems: 'center', marginVertical: 14 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 3, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 38 }}>👤</Text>
          </View>
          <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>(Foto)</Text>

          <Text style={{ fontSize: 15, textAlign: 'center', marginTop: 10, fontWeight: '600' }}>
            {user?.nome_completo}
          </Text>
          <Text style={{ fontSize: 14, textAlign: 'center' }}>
            {isDocente ? `Informática ${user?.campus}\nDEV FullStack` : `${curriculo?.curso || 'Curso não informado'} - ${user?.campus}`}
          </Text>

          {!isDocente && habilidades.length > 0 && (
            <Text style={{ color: colors.ifGreen, fontWeight: '600', marginTop: 6 }}>
              Áreas de interesse: {habilidades.map((h) => `#${h.nome}`).join(' ')}
            </Text>
          )}
        </View>

        {!isDocente ? (
          <>
            <Text style={{ fontWeight: '700', marginBottom: 10 }}>Mural de ideias:</Text>
            {meusProjetos.map((p) => (
              <View key={p.id} style={styles.listBar}>
                <Text>📄 {p.titulo}</Text>
                <Text style={{ fontSize: 12, fontWeight: '700' }}>{p.status}</Text>
              </View>
            ))}

            <TouchableOpacity style={styles.darkButton} onPress={() => setModalCurriculo(true)}>
              <Text style={styles.darkButtonText}>Editar perfil / Mini-Lattes</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={{ fontWeight: '700', marginBottom: 8 }}>Meus projetos (Toque para avaliar inscritos):</Text>
            {meusProjetos.map((p) => (
              <TouchableOpacity key={p.id} style={styles.listBar} onPress={() => verInscritos(p)}>
                <Text>🖥️ {p.titulo}</Text>
                <Text style={{ fontWeight: '700', color: colors.ifGreen }}>Inscritos ➔</Text>
              </TouchableOpacity>
            ))}

            <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 8 }}>Projetos adotados ({adotados.length}):</Text>
            {adotados.map((p) => (
              <View key={p.id} style={styles.listBar}>
                <Text>💡 {p.titulo} ({p.autor_nome})</Text>
              </View>
            ))}
          </>
        )}

        <TouchableOpacity style={[styles.darkButton, { backgroundColor: '#555', marginBottom: 24 }]} onPress={sair}>
          <Text style={styles.darkButtonText}>Sair da conta</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={modalCurriculo} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView>
              <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Meu Mini-Lattes</Text>
              <Text style={styles.label}>Curso</Text>
              <TextInput style={styles.pillInput} value={curso} onChangeText={setCurso} placeholder="Ex: Sistemas para Internet" />
              <Text style={styles.label}>Período / Ano</Text>
              <TextInput style={styles.pillInput} value={periodo} onChangeText={setPeriodo} placeholder="Ex: 4º Período" />
              <Text style={styles.label}>Horas livres por semana</Text>
              <TextInput style={styles.pillInput} keyboardType="numeric" value={horas} onChangeText={setHoras} />
              <Text style={styles.label}>Habilidades (separadas por vírgula)</Text>
              <TextInput style={styles.pillInput} value={tagsTexto} onChangeText={setTagsTexto} placeholder="FrontEnd, UI/UX, Python" />
              <Text style={styles.label}>Resumo / Projetos anteriores</Text>
              <TextInput style={styles.textArea} multiline value={bio} onChangeText={setBio} />
              <Text style={styles.label}>Link Lattes</Text>
              <TextInput style={styles.pillInput} value={lattes} onChangeText={setLattes} />
              <Text style={styles.label}>Link GitHub / Portfólio</Text>
              <TextInput style={styles.pillInput} value={github} onChangeText={setGithub} />

              <TouchableOpacity style={styles.greenButton} onPress={salvarMiniLattes}>
                <Text style={styles.greenButtonText}>Salvar Currículo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.darkButton} onPress={() => setModalCurriculo(false)}>
                <Text style={styles.darkButtonText}>Cancelar</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={!!inscritosModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView>
              <Text style={{ fontSize: 17, fontWeight: '700', marginBottom: 10 }}>
                Inscritos: {inscritosModal?.projeto.titulo}
              </Text>
              {inscritosModal?.lista.length === 0 && <Text>Nenhum aluno inscrito ainda.</Text>}

              {inscritosModal?.lista.map((ins) => (
                <View key={ins.id} style={{ backgroundColor: '#F3F4F6', padding: 12, borderRadius: 12, marginBottom: 10 }}>
                  <Text style={{ fontWeight: '700' }}>{ins.nome_completo} ({ins.status_selecao})</Text>
                  <Text style={{ fontSize: 13 }}>Curso: {ins.curso || 'Não informado'} ({ins.periodo_ou_ano || '-'})</Text>
                  <Text style={{ fontSize: 13 }}>Disponibilidade: {ins.disponibilidade_horas || 0}h/sem</Text>
                  <Text style={{ fontSize: 13 }}>Currículo: {ins.resumo_biografia || '-'}</Text>
                  <Text style={{ fontSize: 13 }}>Motivação: "{ins.mensagem_motivacao}"</Text>

                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                    <TouchableOpacity
                      style={[styles.greenButton, { flex: 1, paddingVertical: 8 }]}
                      onPress={() => decidirCandidato(ins.id, 'Selecionado')}
                    >
                      <Text style={styles.greenButtonText}>Selecionar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.darkButton, { flex: 1, marginTop: 6, paddingVertical: 8 }]}
                      onPress={() => decidirCandidato(ins.id, 'Nao Selecionado')}
                    >
                      <Text style={styles.darkButtonText}>Dispensar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <TouchableOpacity style={styles.darkButton} onPress={() => setInscritosModal(null)}>
                <Text style={styles.darkButtonText}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
