import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { expenseAPI } from '../../services/api';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import moment from 'moment';

interface Expense {
  id: number;
  amount: number;
  description: string;
  category: string;
  date: string;
  created_at: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ExpensesScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [swipedItemId, setSwipedItemId] = useState<number | null>(null);

  // Fetch expenses on component mount
  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await expenseAPI.getAll();
      
      // Log the response to see data structure
      console.log('Expenses API response:', response.data);
      
      // Ensure we have an array
      if (Array.isArray(response.data)) {
        setExpenses(response.data);
      } else {
        console.warn('Expected array but got:', typeof response.data);
        setExpenses([]);
      }
    } catch (error: any) {
      console.error('Error fetching expenses:', error);
      Alert.alert('Error', 'Failed to load expenses. Please try again.');
      setExpenses([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchExpenses();
  };

  const handleDeleteExpense = async (id: number) => {
    try {
      await expenseAPI.delete(id);
      setExpenses(expenses.filter(expense => expense.id !== id));
      Alert.alert('Success', 'Expense deleted successfully');
      setSwipedItemId(null); // Reset swiped item
    } catch (error: any) {
      console.error('Error deleting expense:', error);
      Alert.alert('Error', 'Failed to delete expense. Please try again.');
    } finally {
      setShowDeleteModal(false);
      setSelectedExpense(null);
    }
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setEditAmount(expense.amount?.toString() || '');
    setEditDescription(expense.description || '');
    setEditModalVisible(true);
  };

  const handleUpdateExpense = async () => {
    if (!editingExpense) return;

    const amountValue = parseFloat(editAmount);
    if (!editAmount || isNaN(amountValue) || amountValue <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (!editDescription.trim()) {
      Alert.alert('Error', 'Please enter a description');
      return;
    }

    try {
      const updatedExpense = {
        amount: amountValue,
        description: editDescription.trim(),
        category: editingExpense.category || 'other',
        date: editingExpense.date || new Date().toISOString().split('T')[0],
      };

      const response = await expenseAPI.update(editingExpense.id, updatedExpense);
      
      // Update local state
      setExpenses(expenses.map(expense => 
        expense.id === editingExpense.id ? response.data : expense
      ));
      
      Alert.alert('Success', 'Expense updated successfully');
      setEditModalVisible(false);
      setEditingExpense(null);
    } catch (error: any) {
      console.error('Error updating expense:', error);
      Alert.alert('Error', 'Failed to update expense. Please try again.');
    }
  };

  // Calculate totals with safety checks
  const totalAmount = expenses?.reduce((sum, expense) => {
    const amount = parseFloat(expense.amount as any) || 0;
    return sum + amount;
  }, 0) || 0;

  const todayExpenses = expenses?.filter(expense => {
    if (!expense.date) return false;
    return moment(expense.date).isSame(moment(), 'day');
  }) || [];

  const todayTotal = todayExpenses.reduce((sum, expense) => {
    const amount = parseFloat(expense.amount as any) || 0;
    return sum + amount;
  }, 0);

  // Group expenses by date with safety checks
  const groupedExpenses = expenses?.reduce((groups: { [key: string]: Expense[] }, expense) => {
    if (!expense.date) {
      const noDateKey = 'No Date';
      if (!groups[noDateKey]) groups[noDateKey] = [];
      groups[noDateKey].push(expense);
      return groups;
    }
    
    const date = moment(expense.date).format('YYYY-MM-DD');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(expense);
    return groups;
  }, {}) || {};

  const groupedExpensesArray = Object.entries(groupedExpenses)
    .sort(([dateA], [dateB]) => {
      if (dateA === 'No Date') return 1;
      if (dateB === 'No Date') return -1;
      return moment(dateB).diff(moment(dateA));
    })
    .map(([date, expenses]) => ({
      date,
      expenses: (expenses as Expense[]).sort((a, b) => 
        moment(b.created_at || new Date()).diff(moment(a.created_at || new Date()))
      ),
    }));

  const getCategoryIcon = (category: string) => {
    if (!category) return 'help';
    
    const icons: { [key: string]: string } = {
      'food': 'fast-food',
      'transport': 'car',
      'shopping': 'cart',
      'entertainment': 'film',
      'utilities': 'home',
      'health': 'fitness',
      'education': 'school',
      'travel': 'airplane',
      'other': 'ellipsis-horizontal',
    };
    return icons[category.toLowerCase()] || 'help';
  };

  const getCategoryColor = (category: string) => {
    if (!category) return '#6C757D';
    
    const colors: { [key: string]: string } = {
      'food': '#FF6B6B',
      'transport': '#4ECDC4',
      'shopping': '#FFD166',
      'entertainment': '#06D6A0',
      'utilities': '#118AB2',
      'health': '#EF476F',
      'education': '#7209B7',
      'travel': '#3A86FF',
      'other': '#6C757D',
    };
    return colors[category.toLowerCase()] || '#6C757D';
  };

  // Swipeable Expense Item Component
  const SwipeableExpenseItem = ({ item }: { item: Expense }) => {
    const translateX = useRef(new Animated.Value(0)).current;
    const [showDelete, setShowDelete] = useState(false);
    
    const amount = parseFloat(item.amount as any) || 0;
    const description = item.description || 'No description';
    const category = item.category || 'other';
    const date = item.date ? moment(item.date).format('MMM D, YYYY') : 'No date';

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gestureState) => {
          // Only allow left swipe (negative dx)
          if (gestureState.dx < 0) {
            translateX.setValue(Math.max(gestureState.dx, -80));
            if (gestureState.dx < -40) {
              setShowDelete(true);
            }
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx < -50) {
            // Swiped enough - keep delete button visible
            Animated.spring(translateX, {
              toValue: -80,
              useNativeDriver: true,
              friction: 8,
            }).start();
            setSwipedItemId(item.id);
            setShowDelete(true);
          } else {
            // Not enough swipe - return to original position
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              friction: 8,
            }).start();
            setShowDelete(false);
            if (swipedItemId === item.id) {
              setSwipedItemId(null);
            }
          }
        },
      })
    ).current;

    const handleResetSwipe = () => {
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
      }).start();
      setShowDelete(false);
      setSwipedItemId(null);
    };

    const handleDelete = () => {
      setSelectedExpense(item);
      setShowDeleteModal(true);
      handleResetSwipe();
    };

    // Reset swipe if another item is swiped
    useEffect(() => {
      if (swipedItemId !== null && swipedItemId !== item.id && showDelete) {
        handleResetSwipe();
      }
    }, [swipedItemId]);

    return (
      <View style={styles.swipeContainer}>
        {/* Delete Button (Background) */}
        {showDelete && (
          <TouchableOpacity
            style={styles.deleteBackground}
            onPress={handleDelete}
            activeOpacity={0.9}
          >
            <View style={styles.deleteBackgroundContent}>
              <Ionicons name="trash-outline" size={24} color="white" />
              <Text style={styles.deleteText}>Delete</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Swipeable Content */}
        <Animated.View
          style={[
            styles.expenseItem,
            {
              transform: [{ translateX }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <TouchableOpacity
            style={styles.expenseContent}
            onPress={() => {
              if (showDelete) {
                handleResetSwipe();
              } else {
                setSelectedExpense(item);
              }
            }}
            activeOpacity={0.7}
          >
            <View style={styles.expenseLeft}>
              <View 
                style={[
                  styles.categoryIcon,
                  { backgroundColor: getCategoryColor(category) + '20' }
                ]}
              >
                <Ionicons 
                  name={getCategoryIcon(category) as any} 
                  size={24} 
                  color={getCategoryColor(category)} 
                />
              </View>
              <View style={styles.expenseInfo}>
                <Text style={styles.expenseDescription} numberOfLines={1}>
                  {description}
                </Text>
                <Text style={styles.expenseCategory}>
                  {category} • {date}
                </Text>
              </View>
            </View>
            <View style={styles.expenseRight}>
              <Text style={styles.expenseAmount}>
                ${amount.toFixed(2)}
              </Text>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => handleEditExpense(item)}
              >
                <Ionicons name="create-outline" size={20} color="#007AFF" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  };

  const renderDateGroup = ({ item }: { item: { date: string; expenses: Expense[] } }) => {
    const groupTotal = item.expenses.reduce((sum, expense) => {
      const amount = parseFloat(expense.amount as any) || 0;
      return sum + amount;
    }, 0);
    
    const displayDate = item.date === 'No Date' 
      ? 'No Date' 
      : moment(item.date).format('MMMM D, YYYY');
    
    return (
      <View style={styles.dateGroup}>
        <View style={styles.dateHeader}>
          <Text style={styles.dateText}>
            {displayDate}
          </Text>
          <Text style={styles.groupTotal}>${groupTotal.toFixed(2)}</Text>
        </View>
        <FlatList
          data={item.expenses}
          renderItem={({ item }) => <SwipeableExpenseItem item={item} />}
          keyExtractor={(expense) => expense.id?.toString() || Math.random().toString()}
          scrollEnabled={false}
        />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading expenses...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name || 'User'}!</Text>
          <Text style={styles.subtitle}>Here are your expenses</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Expenses</Text>
          <Text style={styles.summaryValue}>${totalAmount.toFixed(2)}</Text>
          <Text style={styles.summaryCount}>{expenses.length} items</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Today</Text>
          <Text style={styles.summaryValue}>${todayTotal.toFixed(2)}</Text>
          <Text style={styles.summaryCount}>{todayExpenses.length} items</Text>
        </View>
      </View>

      {/* Expenses List */}
      {!expenses || expenses.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="receipt-outline" size={80} color="#ddd" />
          <Text style={styles.emptyStateTitle}>No expenses yet</Text>
          <Text style={styles.emptyStateText}>
            Start adding expenses to see them here
          </Text>
          <TouchableOpacity 
            style={styles.addFirstButton}
            onPress={() => navigation.navigate('Add' as never)}
          >
                <Text style={styles.addFirstButtonText}>Add Your First Expense</Text>
            </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={groupedExpensesArray}
          renderItem={renderDateGroup}
          keyExtractor={(item) => item.date}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#007AFF']}
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Expense</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to delete "{selectedExpense?.description}"?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={() => selectedExpense && handleDeleteExpense(selectedExpense.id)}
              >
                <Text style={styles.deleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Expense Modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.editModalContent}>
            <View style={styles.editModalHeader}>
              <Text style={styles.editModalTitle}>Edit Expense</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.editForm}>
              <Text style={styles.editLabel}>Amount ($)</Text>
              <TextInput
                style={styles.editInput}
                value={editAmount}
                onChangeText={setEditAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
              
              <Text style={styles.editLabel}>Description</Text>
              <TextInput
                style={[styles.editInput, styles.textArea]}
                value={editDescription}
                onChangeText={setEditDescription}
                placeholder="What was this expense for?"
                multiline
                numberOfLines={3}
              />
              
              <TouchableOpacity
                style={styles.updateButton}
                onPress={handleUpdateExpense}
              >
                <Text style={styles.updateButtonText}>Update Expense</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  logoutButton: {
    padding: 8,
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  summaryCount: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  groupTotal: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  // Swipe Container Styles
  swipeContainer: {
    position: 'relative',
    marginBottom: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  deleteBackground: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 80,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  deleteBackgroundContent: {
    alignItems: 'center',
  },
  deleteText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  expenseItem: {
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  expenseContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  expenseCategory: {
    fontSize: 14,
    color: '#999',
  },
  expenseRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expenseAmount: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginRight: 12,
  },
  editButton: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  addFirstButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },
  addFirstButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    lineHeight: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
    marginRight: 8,
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    marginLeft: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  editModalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  editModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  editForm: {
    padding: 20,
  },
  editLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    marginBottom: 20,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  updateButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 10,
  },
  updateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});