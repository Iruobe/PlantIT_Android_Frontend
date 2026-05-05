import Card from '@/components/ui/Card';
import PlantCard from '@/components/ui/PlantCard';
import { Colors } from '@/constants/Colors';
import { Spacing } from '@/constants/Spacing';
import { Typography } from '@/constants/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { api, CarePlanTask, Plant } from '@/services/api';
import { getWeather, WeatherData } from '@/services/weather';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Plant care tips
const PLANT_TIPS = [
  {
    title: 'Pro Tip: Lighting',
    text: 'Most houseplants thrive in bright, indirect sunlight. Rotate them regularly for even growth.',
  },
  {
    title: 'Pro Tip: Watering',
    text: "Stick your finger 2 inches into the soil. If it's dry, it's time to water. Overwatering is the #1 killer of houseplants.",
  },
  {
    title: 'Pro Tip: Humidity',
    text: 'Group plants together to create a humid microclimate. Tropical plants especially love this trick.',
  },
  {
    title: 'Pro Tip: Drainage',
    text: 'Always use pots with drainage holes. Sitting in water causes root rot and can kill your plant quickly.',
  },
  {
    title: 'Pro Tip: Cleaning',
    text: 'Dust your plant leaves monthly with a damp cloth. Clean leaves absorb more light and look healthier.',
  },
];

// Task type icons
type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const TASK_ICONS: Record<string, IconName> = {
  water: 'water',
  fertilize: 'flower',
  sunlight: 'white-balance-sunny',
  rotate: 'rotate-right',
  prune: 'content-cut',
  mist: 'spray',
  inspect: 'magnify',
  repot: 'pot',
  other: 'leaf',
};

// Task type display names
const TASK_TITLES: Record<string, string> = {
  water: 'Water Plant',
  fertilize: 'Fertilize Plant',
  sunlight: 'Sunlight Care',
  rotate: 'Rotate Plant',
  prune: 'Prune Plant',
  mist: 'Mist Plant',
  inspect: 'Inspect Plant',
  repot: 'Repot Plant',
  other: 'Care Task',
};

const StatCard = React.memo(({ icon, value, label, color, colors }: any) => {
  return (
    <Card style={styles.statCard} variant="elevated">
      <MaterialCommunityIcons name={icon} size={24} color={color} />
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </Card>
  );
});

const TaskItem = React.memo(({ task, colors, onToggle, loading }: {
  task: CarePlanTask;
  colors: any;
  onToggle: (taskId: string) => void;
  loading: boolean;
}) => {
  const iconName = TASK_ICONS[task.task_type] || 'leaf';
  const taskTitle = TASK_TITLES[task.task_type] || task.title;
  const priorityColor = task.priority === 'high' ? Colors.error : 
                        task.priority === 'medium' ? Colors.warning : Colors.primary;

  return (
    <TouchableOpacity 
      onPress={() => onToggle(task.task_id)} 
      activeOpacity={0.7}
      disabled={loading}
      style={styles.taskTouchable}
    >
      <View style={styles.taskRow}>
        <Ionicons 
          name={task.completed ? 'checkmark-circle' : 'ellipse-outline'} 
          size={22} 
          color={task.completed ? Colors.healthy : priorityColor} 
        />
        <View style={styles.taskContent}>
          <Text style={[
            styles.taskTitle, 
            { color: colors.text },
            task.completed && styles.taskTitleCompleted
          ]}>
            {taskTitle}
          </Text>
          <Text 
            style={[
              styles.taskDescription, 
              { color: colors.textSecondary },
              task.completed && styles.taskDescriptionCompleted
            ]} 
          >
            {task.description}
          </Text>
          {task.frequency !== 'daily' && task.remaining_this_week !== undefined && (
            <Text style={[styles.taskFrequency, { color: Colors.primary }]}>
              {task.remaining_this_week} more needed this week
            </Text>
          )}
        </View>
        <MaterialCommunityIcons 
          name={iconName} 
          size={18} 
          color={task.completed ? colors.textSecondary : priorityColor} 
        />
      </View>
    </TouchableOpacity>
  );
});

// Group tasks by plant name
interface GroupedTasks {
  plantName: string;
  plantId: string;
  tasks: CarePlanTask[];
}

const groupTasksByPlant = (tasks: CarePlanTask[]): GroupedTasks[] => {
  const groups: Record<string, GroupedTasks> = {};
  
  for (const task of tasks) {
    const key = task.plant_id;
    if (!groups[key]) {
      groups[key] = {
        plantName: task.plant_name,
        plantId: task.plant_id,
        tasks: [],
      };
    }
    groups[key].tasks.push(task);
  }
  
  // Sort groups by plant name, and tasks within each group (incomplete first)
  return Object.values(groups)
    .sort((a, b) => a.plantName.localeCompare(b.plantName))
    .map(group => ({
      ...group,
      tasks: group.tasks.sort((a, b) => Number(a.completed) - Number(b.completed)),
    }));
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = colorScheme === 'dark' ? Colors.dark : Colors.light;
  const { user } = useAuth();
  
  const [plants, setPlants] = useState<Plant[]>([]);
  const [tasks, setTasks] = useState<CarePlanTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [taskToggleLoading, setTaskToggleLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Weather state
  const [weather, setWeather] = useState<WeatherData | null>(null);

  // Random tip - changes on each refresh
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * PLANT_TIPS.length));
  const currentTip = PLANT_TIPS[tipIndex];

  // Fetch weather on mount
  useEffect(() => {
    getWeather().then(setWeather);
  }, []);

  // Get weather icon based on condition
  const getWeatherIcon = (condition: WeatherData['condition'] | undefined) => {
    switch (condition) {
      case 'sunny': return 'sunny';
      case 'partly-cloudy': return 'partly-sunny';
      case 'cloudy': return 'cloudy';
      case 'rainy': return 'rainy';
      case 'night': return 'moon';
      default: return 'sunny';
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (user) {
        fetchPlants();
        fetchTasks();
      } else {
        setLoading(false);
        setTasksLoading(false);
      }
    }, [user])
  );

  const fetchPlants = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    try {
      const data = await api.getPlants();
      setPlants(data);
    } catch (error) {
      console.error('Failed to fetch plants:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    if (!user) {
      setTasksLoading(false);
      return;
    }

    try {
      console.log('Fetching tasks...');
      const data = await api.getTodayTasks();
      console.log('Tasks received:', JSON.stringify(data, null, 2));
      setTasks(data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setTasksLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTipIndex(Math.floor(Math.random() * PLANT_TIPS.length));
    await Promise.all([fetchPlants(), fetchTasks()]);
    getWeather().then(setWeather);
    setRefreshing(false);
  }, []);

  const toggleTask = useCallback(async (taskId: string) => {
    const task = tasks.find(t => t.task_id === taskId);
    if (!task) return;

    setTaskToggleLoading(true);

    try {
      if (task.completed) {
        await api.uncompleteTask(taskId);
      } else {
        await api.completeTask(taskId);
      }
      
      // Refresh tasks after toggle
      await fetchTasks();
    } catch (error) {
      console.error('Failed to toggle task:', error);
    } finally {
      setTaskToggleLoading(false);
    }
  }, [tasks]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 18) return 'Afternoon';
    return 'Evening';
  };

  const getFirstName = () => {
    if (!user?.displayName) return '';
    const firstName = user.displayName.split(' ')[0];
    return firstName.length > 15 ? firstName.slice(0, 15) : firstName;
  };

  const totalPlants = plants.length;
  const avgHealth = plants.length > 0 
    ? Math.round(plants.reduce((sum, p) => sum + (p.health_score ?? 0), 0) / plants.length)
    : 0;
  const pendingTasks = tasks.filter(t => !t.completed).length;

  const handleViewAll = () => {
    router.push('/(tabs)/plants');
  };

  // Group tasks by plant
  const groupedTasks = groupTasksByPlant(tasks);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 100 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.dateText, { color: Colors.primary }]}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </Text>
          <Text 
            style={[styles.greeting, { color: colors.text }]}
            numberOfLines={1}
          >
            {getGreeting()}{getFirstName() ? ` ${getFirstName()}` : ''}
          </Text>
        </View>
        <Card style={styles.weatherCard}>
          <Ionicons 
            name={getWeatherIcon(weather?.condition)} 
            size={28} 
            color={Colors.primary} 
          />
          <View style={styles.weatherInfo}>
            <Text style={[styles.temp, { color: colors.text }]}>
              {weather ? `${weather.temperature}°C` : '--°C'}
            </Text>
            <Text style={[styles.humidity, { color: Colors.primary }]}>
              {weather ? `${weather.humidity}% Humid` : '-- Humid'}
            </Text>
          </View>
        </Card>
      </View>

      {/* Quick Stats */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsContainer}
      >
        <StatCard icon="flower" value={totalPlants.toString()} label="Total Plants" color={Colors.primary} colors={colors} />
        <StatCard icon="heart" value={totalPlants > 0 ? `${avgHealth}%` : '-'} label="Avg Health" color={Colors.healthy} colors={colors} />
        <StatCard icon="clipboard-check" value={pendingTasks.toString()} label="Tasks Due" color={Colors.warning} colors={colors} />
      </ScrollView>

      {/* Your Plants Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Plants</Text>
          <TouchableOpacity onPress={handleViewAll}>
            <Text style={[styles.sectionLink, { color: Colors.primary }]}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : plants.length > 0 ? (
          <FlatList
            horizontal
            data={plants.slice(0, 5)}
            keyExtractor={(item) => item.plant_id}
            renderItem={({ item }) => (
              <View style={styles.plantCardWrapper}>
                <PlantCard 
                  id={item.plant_id}
                  name={item.name}
                  species={item.species}
                  location={item.location}
                  imageUrl={item.image_url}
                  healthScore={item.health_score}
                  variant="grid" 
                />
              </View>
            )}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.plantsScroll}
          />
        ) : (
          <Card style={styles.emptyCard}>
            <Ionicons name="leaf-outline" size={40} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No plants yet. Scan your first plant!
            </Text>
            <TouchableOpacity 
              style={styles.emptyButton}
              onPress={() => router.push('/(tabs)/scan')}
            >
              <Text style={styles.emptyButtonText}>Scan Plant</Text>
            </TouchableOpacity>
          </Card>
        )}
      </View>

      {/* Care Tasks Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Care Tasks</Text>
        
        {tasksLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : groupedTasks.length > 0 ? (
          <View style={styles.tasksList}>
            {groupedTasks.map((group) => (
              <Card key={group.plantId} style={styles.plantTaskCard}>
                <View style={styles.plantTaskHeader}>
                  <Ionicons name="leaf" size={18} color={Colors.primary} />
                  <Text style={[styles.plantTaskName, { color: colors.text }]}>
                    {group.plantName}
                  </Text>
                </View>
                <View style={styles.plantTaskList}>
                  {group.tasks.map((task) => (
                    <TaskItem 
                      key={task.task_id} 
                      task={task} 
                      colors={colors} 
                      onToggle={toggleTask}
                      loading={taskToggleLoading}
                    />
                  ))}
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <Card style={styles.emptyTasksCard}>
            <Ionicons name="checkmark-circle" size={32} color={Colors.healthy} />
            <Text style={[styles.emptyTasksText, { color: colors.text }]}>
              All caught up!
            </Text>
            <Text style={[styles.emptyTasksSubtext, { color: colors.textSecondary }]}>
              Scan a plant to get personalized care tasks.
            </Text>
          </Card>
        )}
      </View>

      {/* Tips Section */}
      <View style={styles.section}>
        <Card style={styles.tipCard}>
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>{currentTip.title}</Text>
            <Text style={styles.tipText}>{currentTip.text}</Text>
            <Text style={styles.tipLink}>Learn More</Text>
          </View>
          <Ionicons name="bulb" size={80} color="rgba(255,255,255,0.1)" style={styles.tipIcon} />
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  paddingHorizontal: Spacing.md,
  paddingTop: Spacing.md,
  paddingBottom: Spacing.sm,
  },
  headerLeft: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  dateText: {
    ...Typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  greeting: {
    ...Typography.h1,
    marginTop: Spacing.xs,
  },
  weatherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  weatherInfo: {
    alignItems: 'flex-end',
  },
  temp: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  humidity: {
    ...Typography.caption,
  },
  statsContainer: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  statCard: {
    minWidth: 110,
    alignItems: 'center',
    gap: Spacing.xs,
    marginRight: Spacing.sm,
  },
  statValue: {
    ...Typography.h2,
  },
  statLabel: {
    ...Typography.caption,
  },
  section: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
  },
  sectionLink: {
    ...Typography.bodySmall,
    fontFamily: 'Inter-SemiBold',
  },
  plantsScroll: {
    paddingRight: Spacing.md,
  },
  plantCardWrapper: {
    width: 160,
    marginRight: Spacing.md,
  },
  loadingContainer: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    ...Typography.body,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    marginTop: Spacing.sm,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    ...Typography.button,
  },
  emptyTasksCard: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    gap: Spacing.xs,
  },
  emptyTasksText: {
    ...Typography.body,
    fontFamily: 'Inter-SemiBold',
  },
  emptyTasksSubtext: {
    ...Typography.caption,
    textAlign: 'center',
  },
  tasksList: {
    gap: Spacing.md,
  },
  plantTaskCard: {
    padding: Spacing.md,
  },
  plantTaskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  plantTaskName: {
    ...Typography.body,
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  plantTaskList: {
    gap: Spacing.xs,
  },
  taskTouchable: {
    paddingVertical: Spacing.xs,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    ...Typography.body,
    fontFamily: 'Inter-Medium',
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  taskDescription: {
    ...Typography.caption,
    marginTop: 2,
  },
  taskDescriptionCompleted: {
    textDecorationLine: 'line-through',
    opacity: 0.5,
  },
  taskFrequency: {
    ...Typography.caption,
    marginTop: Spacing.xs,
    fontFamily: 'Inter-Medium',
  },
  tipCard: {
    backgroundColor: Colors.primary,
    overflow: 'hidden',
    position: 'relative',
  },
  tipContent: {
    maxWidth: '75%',
  },
  tipTitle: {
    ...Typography.h3,
    color: '#FFFFFF',
    marginBottom: Spacing.xs,
  },
  tipText: {
    ...Typography.bodySmall,
    color: 'rgba(255,255,255,0.9)',
    fontStyle: 'italic',
    marginBottom: Spacing.md,
  },
  tipLink: {
    ...Typography.caption,
    color: '#FFFFFF',
    fontFamily: 'Inter-Bold',
    textTransform: 'uppercase',
  },
  tipIcon: {
    position: 'absolute',
    right: -10,
    bottom: -10,
  },
});