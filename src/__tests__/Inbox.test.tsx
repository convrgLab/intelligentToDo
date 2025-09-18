import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Inbox from '../pages/Inbox';
import { AppProvider } from '../contexts/AppContext';
import { apiClient } from '../lib/api-client';

// Mock the API client
vi.mock('../lib/api-client', () => ({
  apiClient: {
    getTasks: vi.fn(),
    getProjects: vi.fn(),
    categorizeTasks: vi.fn(),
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

describe('Inbox', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock successful API responses
    mockApiClient.getTasks.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Test Task 1',
        description: 'Test description',
        projectId: 'inbox',
        listId: 'col-1',
        labels: ['ai-parsed'],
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
      {
        id: 'task-2',
        title: 'Test Task 2',
        description: 'Another test description',
        projectId: '',
        listId: 'col-1',
        labels: [],
        priority: 'medium',
        status: 'todo',
        assignee: 'Jane Doe',
        dueDate: new Date().toISOString(),
        startDate: new Date().toISOString(),
        estimate: 1,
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

  it('renders inbox with loading state initially', () => {
    renderWithProviders(<Inbox />);
    expect(screen.getByText('Loading inbox tasks...')).toBeInTheDocument();
  });

  it('loads and displays inbox data', async () => {
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Task 1')).toBeInTheDocument();
      expect(screen.getByText('Test Task 2')).toBeInTheDocument();
    });
    
    expect(mockApiClient.getTasks).toHaveBeenCalled();
    expect(mockApiClient.getProjects).toHaveBeenCalled();
  });

  it('displays uncategorized tasks count', async () => {
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('2 uncategorized tasks waiting for review')).toBeInTheDocument();
    });
  });

  it('handles AI categorize all functionality', async () => {
    mockApiClient.categorizeTasks.mockResolvedValue([]);
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('AI Categorize All')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('AI Categorize All'));
    
    await waitFor(() => {
      expect(mockApiClient.categorizeTasks).toHaveBeenCalled();
    });
  });

  it('handles bulk assign project functionality', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Bulk Assign Project')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Bulk Assign Project'));
    
    expect(alertSpy).toHaveBeenCalledWith('Bulk project assignment feature coming soon!');
    
    alertSpy.mockRestore();
  });

  it('handles task selection', async () => {
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Task 1')).toBeInTheDocument();
    });
    
    const checkbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(checkbox);
    
    expect(screen.getByText('1 task selected')).toBeInTheDocument();
  });

  it('handles select all functionality', async () => {
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Select all tasks')).toBeInTheDocument();
    });
    
    const selectAllCheckbox = screen.getByText('Select all tasks').previousElementSibling;
    fireEvent.click(selectAllCheckbox!);
    
    expect(screen.getByText('2 tasks selected')).toBeInTheDocument();
  });

  it('handles accept all suggestions', async () => {
    mockApiClient.categorizeTasks.mockResolvedValue([]);
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Task 1')).toBeInTheDocument();
    });
    
    // Select a task first
    const checkbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(checkbox);
    
    // Click accept all suggestions
    fireEvent.click(screen.getByText('Accept All Suggestions'));
    
    await waitFor(() => {
      expect(mockApiClient.categorizeTasks).toHaveBeenCalled();
    });
  });

  it('handles re-categorize functionality', async () => {
    mockApiClient.categorizeTasks.mockResolvedValue([]);
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Task 1')).toBeInTheDocument();
    });
    
    // Select a task first
    const checkbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(checkbox);
    
    // Click re-categorize
    fireEvent.click(screen.getByText('Re-categorize'));
    
    await waitFor(() => {
      expect(mockApiClient.categorizeTasks).toHaveBeenCalled();
    });
  });

  it('handles individual task accept suggestion', async () => {
    mockApiClient.categorizeTasks.mockResolvedValue([]);
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Accept')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Accept'));
    
    await waitFor(() => {
      expect(mockApiClient.categorizeTasks).toHaveBeenCalled();
    });
  });

  it('handles individual task reject suggestion', async () => {
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Reject')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Reject'));
    
    // Should not call categorize API for reject
    expect(mockApiClient.categorizeTasks).not.toHaveBeenCalled();
  });

  it('displays empty state when no uncategorized tasks', async () => {
    mockApiClient.getTasks.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Test Task 1',
        description: 'Test description',
        projectId: 'proj-1', // Has project, not uncategorized
        listId: 'col-1',
        labels: [],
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
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Inbox is empty!')).toBeInTheDocument();
    });
  });

  it('disables buttons when no tasks available', async () => {
    mockApiClient.getTasks.mockResolvedValue([]);
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('Bulk Assign Project')).toBeDisabled();
      expect(screen.getByText('AI Categorize All')).toBeDisabled();
    });
  });

  it('shows categorizing state during AI categorization', async () => {
    // Mock a delayed response
    mockApiClient.categorizeTasks.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve([]), 100))
    );
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      expect(screen.getByText('AI Categorize All')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('AI Categorize All'));
    
    expect(screen.getByText('Categorizing...')).toBeInTheDocument();
  });

  it('handles API errors gracefully', async () => {
    mockApiClient.getTasks.mockRejectedValue(new Error('API Error'));
    mockApiClient.getProjects.mockRejectedValue(new Error('API Error'));
    
    renderWithProviders(<Inbox />);
    
    await waitFor(() => {
      // Should still render the UI even with errors
      expect(screen.getByText('Inbox')).toBeInTheDocument();
    });
  });
});
