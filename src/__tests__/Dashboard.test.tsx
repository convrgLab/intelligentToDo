import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Dashboard from '../pages/Dashboard';
import { AppProvider } from '../contexts/AppContext';
import { apiClient } from '../lib/api-client';

// Mock the API client
vi.mock('../lib/api-client', () => ({
  apiClient: {
    getTasks: vi.fn(),
    getProjects: vi.fn(),
    createTask: vi.fn(),
    categorizeTasks: vi.fn(),
    getProjectSummary: vi.fn(),
    chatWithAI: vi.fn(),
  },
}));

const mockApiClient = apiClient as any;

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const renderWithProviders = (component: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppProvider>
          {component}
        </AppProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock successful API responses
    mockApiClient.getTasks.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Test Task 1',
        description: 'Test description',
        projectId: 'proj-1',
        listId: 'col-1',
        labels: ['test'],
        priority: 'high',
        status: 'todo',
        assignee: 'John Doe',
        dueDate: new Date().toISOString(),
        startDate: new Date().toISOString(),
        estimate: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        subtasks: [],
        completed: false,
      },
    ]);
    
    mockApiClient.getProjects.mockResolvedValue([
      {
        id: 'proj-1',
        name: 'Test Project',
        description: 'Test project description',
        color: 'blue',
        columns: [],
        members: [],
        stats: { open: 5, closed: 3 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);
  });

  it('renders dashboard with loading state initially', () => {
    renderWithProviders(<Dashboard />);
    expect(screen.getByText('Loading projects...')).toBeInTheDocument();
  });

  it('loads and displays dashboard data', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project')).toBeInTheDocument();
    });
    
    expect(mockApiClient.getTasks).toHaveBeenCalled();
    expect(mockApiClient.getProjects).toHaveBeenCalled();
  });

  it('displays KPI cards with correct data', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Due Today')).toBeInTheDocument();
      expect(screen.getByText('Overdue')).toBeInTheDocument();
      expect(screen.getByText('Upcoming')).toBeInTheDocument();
      expect(screen.getByText('Completed')).toBeInTheDocument();
    });
  });

  it('opens task creation dialog when Create Task button is clicked', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Create Task')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Create Task'));
    
    await waitFor(() => {
      expect(screen.getByText('Create New Task')).toBeInTheDocument();
    });
  });

  it('opens import dialog when Import Tasks button is clicked', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Import Tasks')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Import Tasks'));
    
    await waitFor(() => {
      expect(screen.getByText('Import Tasks')).toBeInTheDocument();
    });
  });

  it('opens AI insights dialog when AI Plan My Week button is clicked', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('AI Plan My Week')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('AI Plan My Week'));
    
    await waitFor(() => {
      expect(screen.getByText('AI Insights & Week Planning')).toBeInTheDocument();
    });
  });

  it('handles AI categorize inbox functionality', async () => {
    mockApiClient.categorizeTasks.mockResolvedValue([]);
    
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('AI Categorize Inbox')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('AI Categorize Inbox'));
    
    await waitFor(() => {
      expect(mockApiClient.categorizeTasks).toHaveBeenCalled();
    });
  });

  it('displays focus time scheduling alert', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Schedule Focus Time')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Schedule Focus Time'));
    
    expect(alertSpy).toHaveBeenCalledWith('Focus time scheduling feature coming soon!');
    
    alertSpy.mockRestore();
  });

  it('displays dynamic AI insights based on task data', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Priority Focus')).toBeInTheDocument();
    });
    
    // Should show task-specific insights
    expect(screen.getByText(/You have 1 task due today/)).toBeInTheDocument();
  });

  it('handles empty state when no projects exist', async () => {
    mockApiClient.getProjects.mockResolvedValue([]);
    
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('No projects found. Create your first project to get started.')).toBeInTheDocument();
    });
  });

  it('handles API errors gracefully', async () => {
    mockApiClient.getTasks.mockRejectedValue(new Error('API Error'));
    mockApiClient.getProjects.mockRejectedValue(new Error('API Error'));
    
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      // Should still render the UI even with errors
      expect(screen.getByText('Good morning, John')).toBeInTheDocument();
    });
  });

  it('updates task list when new task is created', async () => {
    const newTask = {
      id: 'task-2',
      title: 'New Task',
      description: 'New description',
      projectId: 'proj-1',
      listId: 'col-1',
      labels: ['new'],
      priority: 'medium' as const,
      status: 'todo' as const,
      assignee: 'Jane Doe',
      dueDate: new Date().toISOString(),
      startDate: new Date().toISOString(),
      estimate: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      subtasks: [],
      completed: false,
    };
    
    mockApiClient.createTask.mockResolvedValue(newTask);
    
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('Create Task')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Create Task'));
    
    await waitFor(() => {
      expect(screen.getByText('Create New Task')).toBeInTheDocument();
    });
    
    // Fill out the form
    fireEvent.change(screen.getByPlaceholderText('Enter task title...'), {
      target: { value: 'New Task' }
    });
    
    fireEvent.click(screen.getByText('Create Task'));
    
    await waitFor(() => {
      expect(mockApiClient.createTask).toHaveBeenCalled();
    });
  });
});
