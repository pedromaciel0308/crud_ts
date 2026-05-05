import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SafeAreaView
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import {
  Banco,
  createTable,
  insertUsuario,
  selectUsuarios,
  deleteUsuario,
  updateUsuario
} from './Banco/Config';

const THEME = {
  primary: '#01001f',
  card: '#0a0935',
  gold: '#D4AF37',
  goldLight: '#F5E6BE',
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  error: '#FF5252',
};

export default function App() {
  const [db, setDb] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Inicializar banco e carregar dados
  useEffect(() => {
    async function init() {
      try {
        const database = await Banco();
        await createTable(database);
        setDb(database);
        await loadUsuarios(database);
      } catch (error) {
        console.error("Erro ao inicializar:", error);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const loadUsuarios = async (database) => {
    const currentDb = database || db;
    if (!currentDb) return;
    const data = await selectUsuarios(currentDb);
    setUsuarios(data || []);
  };

  const maskCPF = (text) => {
    const cleaned = text.replace(/\D/g, '').substring(0, 11);
    let masked = cleaned;
    if (cleaned.length > 9) {
      masked = `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9, 11)}`;
    } else if (cleaned.length > 6) {
      masked = `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}`;
    } else if (cleaned.length > 3) {
      masked = `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}`;
    }
    return masked;
  };

  const maskDate = (text) => {
    const cleaned = text.replace(/\D/g, '').substring(0, 8);
    let masked = cleaned;
    if (cleaned.length > 4) {
      masked = `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}/${cleaned.slice(4, 8)}`;
    } else if (cleaned.length > 2) {
      masked = `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`;
    }
    return masked;
  };

  const handleSave = async () => {
    if (!nome.trim() || !email.trim() || !cpf.trim() || !nascimento.trim()) {
      Alert.alert('Campos Obrigatórios', 'Por favor, preencha todos os campos para prosseguir.');
      return;
    }

    try {
      if (editingId) {
        await updateUsuario(db, editingId, nome, email, cpf, nascimento);
        setEditingId(null);
      } else {
        await insertUsuario(db, nome, email, cpf, nascimento);
      }
      clearForm();
      await loadUsuarios();
    } catch (error) {
      Alert.alert('Erro no Banco', 'Não foi possível salvar os dados. Tente novamente.');
    }
  };

  const clearForm = () => {
    setNome('');
    setEmail('');
    setCpf('');
    setNascimento('');
    setEditingId(null);
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Confirmar Exclusão',
      'Deseja realmente remover este registro do sistema?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await deleteUsuario(db, id);
            await loadUsuarios();
          },
        },
      ]
    );
  };

  const handleEdit = (usuario) => {
    setEditingId(usuario.ID_US);
    setNome(usuario.NOME_US);
    setEmail(usuario.EMAIL_US);
    setCpf(usuario.CPF_US || '');
    setNascimento(usuario.NASC_US || '');
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <FontAwesome5 name="user-circle" size={20} color={THEME.gold} />
        <Text style={styles.userName}>{item.NOME_US}</Text>
      </View>
      
      <View style={styles.cardContent}>
        <View style={styles.infoRow}>
          <MaterialIcons name="email" size={16} color={THEME.goldLight} />
          <Text style={styles.userEmail}>{item.EMAIL_US}</Text>
        </View>
        <View style={styles.infoRow}>
          <FontAwesome5 name="id-card" size={14} color={THEME.goldLight} />
          <Text style={styles.userInfoText}>CPF: {item.CPF_US}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialIcons name="cake" size={16} color={THEME.goldLight} />
          <Text style={styles.userInfoText}>Nascimento: {item.NASC_US}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionButton}>
          <MaterialIcons name="edit" size={22} color={THEME.gold} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item.ID_US)} style={styles.actionButton}>
          <MaterialIcons name="delete-outline" size={22} color={THEME.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.gold} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Premium</Text>
            <Text style={styles.headerSubtitle}>Gerenciamento de Usuários</Text>
          </View>
          <FontAwesome5 name="crown" size={30} color={THEME.gold} />
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {editingId ? 'Editar Registro' : 'Novo Cadastro'}
          </Text>
          
          <View style={styles.inputContainer}>
            <MaterialIcons name="person" size={20} color={THEME.gold} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Nome Completo"
              placeholderTextColor="#666"
              value={nome}
              onChangeText={setNome}
            />
          </View>

          <View style={styles.inputContainer}>
            <MaterialIcons name="email" size={20} color={THEME.gold} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email Corporativo"
              placeholderTextColor="#666"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 10 }]}>
              <FontAwesome5 name="id-card" size={16} color={THEME.gold} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="CPF"
                placeholderTextColor="#666"
                value={cpf}
                onChangeText={(t) => setCpf(maskCPF(t))}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputContainer, { flex: 1 }]}>
              <MaterialIcons name="event" size={20} color={THEME.gold} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Nascimento"
                placeholderTextColor="#666"
                value={nascimento}
                onChangeText={(t) => setNascimento(maskDate(t))}
                keyboardType="numeric"
              />
            </View>
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>
              {editingId ? 'SALVAR ALTERAÇÕES' : 'CONFIRMAR CADASTRO'}
            </Text>
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity style={styles.cancelButton} onPress={clearForm}>
              <Text style={styles.cancelButtonText}>CANCELAR EDIÇÃO</Text>
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={usuarios}
          keyExtractor={(item) => item.ID_US.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialIcons name="folder-open" size={60} color="#333" />
              <Text style={styles.emptyText}>Nenhum registro encontrado no sistema.</Text>
            </View>
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.primary,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: THEME.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 30,
  },
  headerTitle: {
    fontSize: 14,
    color: THEME.gold,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  headerSubtitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: THEME.text,
  },
  formCard: {
    backgroundColor: THEME.card,
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    marginBottom: 20,
    elevation: 10,
    shadowColor: THEME.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  formTitle: {
    color: THEME.gold,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    marginBottom: 15,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
    color: THEME.text,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
  },
  saveButton: {
    backgroundColor: THEME.gold,
    borderRadius: 12,
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: THEME.primary,
    fontWeight: '900',
    fontSize: 15,
    letterSpacing: 1.5,
  },
  cancelButton: {
    marginTop: 15,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: THEME.card,
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: THEME.gold,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: THEME.text,
    marginLeft: 10,
  },
  cardContent: {
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  userEmail: {
    fontSize: 14,
    color: THEME.textSecondary,
    marginLeft: 8,
  },
  userInfoText: {
    fontSize: 13,
    color: THEME.textSecondary,
    marginLeft: 10,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 12,
  },
  actionButton: {
    marginLeft: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    color: '#444',
    marginTop: 15,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

