
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  FAB,
  ActivityIndicator,
  TextInput,
  Modal,
  Portal,
} from 'react-native-paper';


const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000/api";

function formatDate(ts: string | number | Date): string {
  try {
    const date = new Date(ts);
    
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(ts);
  }
}

function ConnectionTest({ onTest }: { onTest: () => void }) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const testConnection = async () => {
    setTesting(true);
    setResult(null);
    try {
      const res = await fetch(`${API_URL}/items`);
      if (res.ok) {
        setResult({ success: true, message: "Conexão bem-sucedida! ✅" });
        if (onTest) onTest();
      } else {
        setResult({ 
          success: false, 
          message: `Erro ${res.status}: ${res.statusText}` 
        });
      }
    } catch (err: any) {
      setResult({ 
        success: false, 
        message: `Falha na conexão: ${err.message}` 
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card style={styles.connectionCard}>
      <Card.Content>
        <View style={styles.connectionContent}>
          <View style={styles.connectionInfo}>
            <Text variant="titleSmall">Teste de Conexão</Text>
            <Text variant="bodySmall" style={styles.urlText}>
              API: {API_URL}
            </Text>
            {result && (
              <Text 
                style={[
                  styles.resultText,
                  { color: result.success ? '#4CAF50' : '#F44336' }
                ]}
              >
                {result.message}
              </Text>
            )}
          </View>
          <Button
            mode="contained"
            onPress={testConnection}
            disabled={testing}
            loading={testing}
            compact
          >
            Testar
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

function ItemForm({ 
  visible, 
  onDismiss, 
  initial, 
  onSuccess 
}: { 
  visible: boolean;
  onDismiss: () => void;
  initial: any;
  onSuccess: (result: any) => void;
}) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    name: "",
    email: ""
  });
  const [saving, setSaving] = useState(false);
  const isEdit = !!initial?.id;

  React.useEffect(() => {
    if (initial) {
      setFormData({
        title: initial.title || initial.name || "",
        description: initial.description || "",
        name: initial.name || initial.title || "",
        email: initial.email || ""
      });
    } else {
      setFormData({ title: "", description: "", name: "", email: "" });
    }
  }, [initial, visible]);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(formData).filter(([_, value]) => value !== "")
      );

      const url = isEdit ? `${API_URL}/items/${initial.id}` : `${API_URL}/items`;
      const method = isEdit ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Erro ${res.status}: ${errorText}`);
      }
      
      const data = await res.json();
      onSuccess(data);
      onDismiss();
      setFormData({ title: "", description: "", name: "", email: "" });
    } catch (err: any) {
      console.error("Erro ao salvar:", err);
      Alert.alert("Erro", `Falha ao salvar: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modalContainer}
      >
        <Card>
          <Card.Content>
            <Text variant="titleLarge" style={styles.modalTitle}>
              {isEdit ? "Editar Item" : "Novo Item"}
            </Text>
            
            <TextInput
              label="Título/Nome *"
              value={formData.title || formData.name}
              onChangeText={(text) => setFormData(prev => ({
                ...prev,
                title: text,
                name: text
              }))}
              style={styles.input}
              mode="outlined"
              placeholder="Digite o título ou nome"
            />
            
            <TextInput
              label="Email"
              value={formData.email}
              onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
              style={styles.input}
              mode="outlined"
              keyboardType="email-address"
              placeholder="email@exemplo.com"
            />
            
            <TextInput
              label="Descrição"
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              style={styles.input}
              mode="outlined"
              multiline
              numberOfLines={3}
              placeholder="Digite uma descrição..."
            />

            <View style={styles.modalButtons}>
              <Button
                mode="outlined"
                onPress={onDismiss}
                style={styles.modalButton}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={saving}
                disabled={saving || !formData.title}
                style={styles.modalButton}
              >
                {saving ? "Salvando..." : isEdit ? "Atualizar" : "Criar"}
              </Button>
            </View>
          </Card.Content>
        </Card>
      </Modal>
    </Portal>
  );
}

function ItemList({ 
  items, 
  onEdit, 
  onDelete, 
  loading, 
  onRefresh, 
  refreshing 
}: { 
  items: any[];
  onEdit: (item: any) => void;
  onDelete: (id: string | number) => void;
  loading: boolean;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Carregando itens...</Text>
      </View>
    );
  }

  if (!items || items.length === 0) {
    return (
      <Card style={styles.emptyCard}>
        <Card.Content style={styles.emptyContent}>
          <Text variant="titleMedium" style={styles.emptyText}>
            Nenhum item encontrado
          </Text>
          <Text variant="bodySmall" style={styles.emptySubtext}>
            Clique em "Novo Item" para adicionar o primeiro item.
          </Text>
          <Button mode="contained" onPress={onRefresh} style={styles.emptyButton}>
            Recarregar
          </Button>
        </Card.Content>
      </Card>
    );
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      style={styles.itemsScrollView}
      showsVerticalScrollIndicator={false}
    >
      {items.map((item) => (
        <Card key={item.id} style={styles.itemCard} mode="elevated">
          <Card.Content>
            <View style={styles.itemHeader}>
              <View style={styles.itemTitleContainer}>
                <Text variant="titleMedium" style={styles.itemTitle} numberOfLines={1}>
                  {item.title || item.name || `Item #${item.id}`}
                </Text>
                <Text variant="bodySmall" style={styles.itemId}>
                  ID: {item.id}
                </Text>
              </View>
              <View style={styles.itemActions}>
                <Button
                  mode="outlined"
                  compact
                  onPress={() => onEdit(item)}
                  style={styles.smallButton}
                  icon="pencil"
                >
                  Editar
                </Button>
                <Button
                  mode="contained"
                  compact
                  buttonColor="#8964eeff"
                  onPress={() => onDelete(item.id)}
                  style={styles.smallButton}
                  icon="delete"
                >
                  Excluir
                </Button>
              </View>
            </View>
            
            {(item.description || item.email) && (
              <Text variant="bodyMedium" style={styles.itemDescription}>
                {item.description || item.email}
              </Text>
            )}
            
            <View style={styles.itemMeta}>
              {item.createdAt && (
                <View style={styles.metaItem}>
                  <Text variant="bodySmall" style={styles.metaLabel}>Criado:</Text>
                  <Text variant="bodySmall" style={styles.metaValue}>
                    {formatDate(item.createdAt)}
                  </Text>
                </View>
              )}
              {item.updatedAt && (
                <View style={styles.metaItem}>
                  <Text variant="bodySmall" style={styles.metaLabel}>Atualizado:</Text>
                  <Text variant="bodySmall" style={styles.metaValue}>
                    {formatDate(item.updatedAt)}
                  </Text>
                </View>
              )}
            </View>
          </Card.Content>
        </Card>
      ))}
    </ScrollView>
  );
}

export default function ApiScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEdit, setIsEdit] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔗 Conectando à API:', `${API_URL}/items`);
      const res = await fetch(`${API_URL}/items`);
      console.log('📊 Status da resposta:', res.status);
      
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      
      const data = await res.json();
      console.log('✅ Dados recebidos:', data);
      setItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("❌ Erro ao carregar itens:", err);
      setError(`Falha ao carregar itens. Verifique: 
1. Servidor da API está rodando
2. URL correta: ${API_URL}
3. CORS habilitado no servidor
Erro: ${err.message}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchItems();
  };

  const handleDelete = async (id: string | number) => {
    Alert.alert(
      "Confirmar Exclusão",
      "Tem certeza que deseja excluir este item?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await fetch(`${API_URL}/items/${id}`, { 
                method: "DELETE" 
              });
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              setItems((s) => s.filter((i) => i.id !== id));
              Alert.alert("Sucesso", "Item excluído com sucesso!");
            } catch (err) {
              console.error(err);
              Alert.alert("Erro", "Não foi possível excluir o item.");
            }
          },
        },
      ]
    );
  };

  const handleSave = (result: any) => {
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.id === result.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = result;
        return copy;
      }
      return [result, ...prev];
    });
    setSelected(null);
    setFormVisible(false);
    Alert.alert("Sucesso", isEdit ? "Item atualizado com sucesso!" : "Item criado com sucesso!");
  };

  const handleEdit = (item: any) => {
    setSelected(item);
    setIsEdit(true);
    setFormVisible(true);
  };

  const handleNewItem = () => {
    setSelected(null);
    setIsEdit(false);
    setFormVisible(true);
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <Card style={styles.headerCard}>
          <Card.Content>
            <Text variant="headlineSmall" style={styles.headerTitle}>
                    API PRODUTOS
            </Text>
            <Text variant="bodyMedium" style={styles.headerSubtitle}>
              Conexão: {API_URL}
            </Text>
            <View style={styles.headerStats}>
              <Text variant="bodySmall" style={styles.statsText}>
                📊 {items.length} itens
              </Text>
              <Text variant="bodySmall" style={styles.statsText}>
                ⚡ Status: {loading ? 'Carregando...' : 'Conectado'}
              </Text>
            </View>
          </Card.Content>
        </Card>

        <ConnectionTest onTest={fetchItems} />

        {/* Lista de Itens */}
        <Card style={styles.mainCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Text variant="titleLarge">📋 Lista de Itens</Text>
              <Button
                mode="contained"
                icon="plus"
                onPress={handleNewItem}
                style={styles.newButton}
              >
                Novo Item
              </Button>
            </View>

            {error && (
              <Card style={styles.errorCard}>
                <Card.Content>
                  <Text variant="titleSmall" style={styles.errorTitle}>⚠️ Erro</Text>
                  <Text style={styles.errorText}>{error}</Text>
                  <Button 
                    mode="contained" 
                    onPress={fetchItems}
                    style={styles.retryButton}
                    icon="refresh"
                  >
                    Tentar Novamente
                  </Button>
                </Card.Content>
              </Card>
            )}

            <ItemList
              items={items}
              onEdit={handleEdit}
              onDelete={handleDelete}
              loading={loading}
              onRefresh={onRefresh}
              refreshing={refreshing}
            />
          </Card.Content>
        </Card>

        {/* Informações */}
        <Card style={styles.infoCard}>
          <Card.Content>
            <Text variant="titleSmall" style={styles.infoTitle}>
              ℹ️ Endpoints da API
            </Text>
            <View style={styles.endpointsList}>
              <View style={styles.endpointItem}>
                <Text style={styles.endpointMethod}>GET</Text>
                <Text style={styles.endpointPath}>{API_URL}/items</Text>
                <Text style={styles.endpointDesc}>Listar itens</Text>
              </View>
              <View style={styles.endpointItem}>
                <Text style={styles.endpointMethod}>POST</Text>
                <Text style={styles.endpointPath}>{API_URL}/items</Text>
                <Text style={styles.endpointDesc}>Criar item</Text>
              </View>
              <View style={styles.endpointItem}>
                <Text style={styles.endpointMethod}>PUT</Text>
                <Text style={styles.endpointPath}>{API_URL}/items/:id</Text>
                <Text style={styles.endpointDesc}>Atualizar item</Text>
              </View>
              <View style={styles.endpointItem}>
                <Text style={styles.endpointMethod}>DELETE</Text>
                <Text style={styles.endpointPath}>{API_URL}/items/:id</Text>
                <Text style={styles.endpointDesc}>Excluir item</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Dicas */}
        <Card style={styles.tipsCard}>
          <Card.Content>
            <Text variant="titleSmall" style={styles.tipsTitle}>
              💡 Dicas
            </Text>
            <View style={styles.tipsList}>
              <Text style={styles.tip}>• Para dispositivo físico, use seu IP no .env</Text>
              <Text style={styles.tip}>• Verifique se o CORS está habilitado no servidor</Text>
              <Text style={styles.tip}>• Use F5 para recarregar a página web</Text>
              <Text style={styles.tip}>• No mobile, arraste para baixo para atualizar</Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Botão Flutuante */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleNewItem}
        label="Novo Item"
        color="white"
      />

      {/* Modal do Formulário */}
      <ItemForm
        visible={formVisible}
        onDismiss={() => setFormVisible(false)}
        initial={selected}
        onSuccess={handleSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  headerCard: {
    margin: 16,
    marginBottom: 12,
    backgroundColor: '#3b82f6',
    elevation: 4,
  },
  headerTitle: {
    color: 'white',
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    fontSize: 14,
  },
  headerStats: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 16,
  },
  statsText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
  },
  connectionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
  },
  connectionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  connectionInfo: {
    flex: 1,
  },
  urlText: {
    color: '#666',
    marginTop: 4,
    fontSize: 12,
  },
  resultText: {
    marginTop: 4,
    fontWeight: '500',
    fontSize: 12,
  },
  mainCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  newButton: {
    borderRadius: 8,
  },
  errorCard: {
    marginBottom: 16,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  errorTitle: {
    color: '#dc2626',
    marginBottom: 8,
  },
  errorText: {
    color: '#991b1b',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: '#dc2626',
  },
  itemsScrollView: {
    maxHeight: 500,
  },
  itemCard: {
    marginBottom: 10,
    backgroundColor: 'white',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  itemTitleContainer: {
    flex: 1,
    marginRight: 12,
  },
  itemTitle: {
    color: '#1f2937',
    marginBottom: 2,
  },
  itemId: {
    color: '#6b7280',
    fontSize: 10,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallButton: {
    minWidth: 80,
  },
  itemDescription: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 12,
  },
  itemMeta: {
    flexDirection: 'column',
    gap: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaLabel: {
    color: '#9ca3af',
    fontSize: 10,
    fontWeight: '600',
  },
  metaValue: {
    color: '#6b7280',
    fontSize: 10,
  },
  emptyCard: {
    marginVertical: 24,
    backgroundColor: '#f9fafb',
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: '#374151',
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#6b7280',
    fontSize: 12,
    marginBottom: 16,
    textAlign: 'center',
  },
  emptyButton: {
    borderRadius: 8,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#6b7280',
  },
  infoCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#eff6ff',
    elevation: 1,
  },
  infoTitle: {
    color: '#1e40af',
    marginBottom: 12,
  },
  endpointsList: {
    gap: 8,
  },
  endpointItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 6,
    gap: 8,
  },
  endpointMethod: {
    backgroundColor: '#3b82f6',
    color: 'white',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
    fontWeight: 'bold',
    minWidth: 40,
    textAlign: 'center',
  },
  endpointPath: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#374151',
  },
  endpointDesc: {
    fontSize: 11,
    color: '#6b7280',
  },
  tipsCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    backgroundColor: '#f0fdf4',
    elevation: 1,
  },
  tipsTitle: {
    color: '#166534',
    marginBottom: 12,
  },
  tipsList: {
    gap: 6,
  },
  tip: {
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 16,
  },
  modalContainer: {
    margin: 20,
  },
  modalTitle: {
    marginBottom: 20,
    color: '#1f2937',
  },
  input: {
    marginBottom: 16,
    backgroundColor: 'white',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 12,
  },
  modalButton: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#3b82f6',
    borderRadius: 50,
    elevation: 6,
  },
});