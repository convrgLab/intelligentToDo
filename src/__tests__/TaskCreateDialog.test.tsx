import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import { TaskCreateDialog } from '../components/dialogs/TaskCreateDialog';
import { apiClient } from '../lib/api-client';

// Mock the API client
vi.mock('../lib/api-client', () => ({
  apiClient: {
    getProjects: vi.fn(),
    createTask: vi.fn(),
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
      {component}
    </QueryClientProvider>
  );
};

describe('TaskCreateDialog', () => {
  const mockOnOpenChange = vi.fn();
  const mockOnTaskCreated = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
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

  it('renders dialog when open', () => {
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    expect(screen.getByText('Create New Task')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    renderWithProviders(
      <TaskCreateDialog
        open={false}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    expect(screen.queryByText('Create New Task')).not.toBeInTheDocument();
  });

  it('loads projects on open', async () => {
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    await waitFor(() => {
      expect(mockApiClient.getProjects).toHaveBeenCalled();
    });
  });

  it('displays project options in select', async () => {
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Test Project')).toBeInTheDocument();
    });
  });

  it('validates required fields', async () => {
    mockApiClient.createTask.mockResolvedValue({
      id: 'task-1',
      title: 'Test Task',
      description: '',
      projectId: 'proj-1',
      listId: 'col-1',
      labels: [],
      priority: 'medium',
      status: 'todo',
      assignee: '',
      dueDate: undefined,
      startDate: undefined,
      estimate: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      subtasks: [],
      completed: false,
    });
    
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Create Task')).toBeInTheDocument();
    });
    
    // Try to submit without filling required fields
    fireEvent.click(screen.getByText('Create Task'));
    
    // Button should be disabled
    expect(screen.getByText('Create Task')).toBeDisabled();
  });

  it('creates task when form is submitted', async () => {
    const mockTask = {
      id: 'task-1',
      title: 'Test Task',
      description: 'Test description',
      projectId: 'proj-1',
      listId: 'col-1',
      labels: ['test'],
      priority: 'high' as const,
      status: 'todo' as const,
      assignee: 'John Doe',
      dueDate: new Date().toISOString(),
      startDate: new Date().toISOString(),
      estimate: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      subtasks: [],
      completed: false,
    };
    
    mockApiClient.createTask.mockResolvedValue(mockTask);
    
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Test Project')).toBeInTheDocument();
    });
    
    // Fill out the form
    fireEvent.change(screen.getByPlaceholderText('Enter task title...'), {
      target: { value: 'Test Task' }
    });
    
    fireEvent.change(screen.getByPlaceholderText('Enter task description...'), {
      target: { value: 'Test description' }
    });
    
    fireEvent.change(screen.getByPlaceholderText('Enter assignee name...'), {
      target: { value: 'John Doe' }
    });
    
    fireEvent.change(screen.getByPlaceholderText('0'), {
      target: { value: '2' }
    });
    
    fireEvent.change(screen.getByPlaceholderText('Enter labels separated by commas...'), {
      target: { value: 'test, important' }
    });
    
    // Submit the form
    fireEvent.click(screen.getByText('Create Task'));
    
    await waitFor(() => {
      expect(mockApiClient.createTask).toHaveBeenCalledWith({
        title: 'Test Task',
        description: 'Test description',
        projectId: 'proj-1',
        priority: 'medium',
        assignee: 'John Doe',
        dueDate: undefined,
        estimate: 2,
        labels: ['test', 'important'],
        status: 'todo',
        listId: '',
        subtasks: [],
        completed: false,
      });
    });
    
    expect(mockOnTaskCreated).toHaveBeenCalledWith(mockTask);
    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('handles API errors gracefully', async () => {
    mockApiClient.createTask.mockRejectedValue(new Error('API Error'));
    
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Test Project')).toBeInTheDocument();
    });
    
    // Fill out the form
    fireEvent.change(screen.getByPlaceholderText('Enter task title...'), {
      target: { value: 'Test Task' }
    });
    
    // Submit the form
    fireEvent.click(screen.getByText('Create Task'));
    
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Failed to create task. Please try again.');
    });
    
    alertSpy.mockRestore();
  });

  it('resets form when dialog is closed', async () => {
    renderWithProviders(
      <TaskCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Test Project')).toBeInTheDocument();
    });
    
    // Fill out the form
    fireEvent.change(screen.getByPlaceholderText('Enter task title...'), {
      target: { value: 'Test Task' }
    });
    
    // Close the dialog
    fireEvent.click(screen.getByText('Cancel'));
    
    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });
});
