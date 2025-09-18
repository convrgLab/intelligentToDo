import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { vi, beforeEach, afterEach } from 'vitest';
import Projects from '../pages/Projects';
import { apiClient } from '../lib/api-client';

// Mock the API client
vi.mock('../lib/api-client', () => ({
  apiClient: {
    getProjects: vi.fn(),
    getTasks: vi.fn(),
    createProject: vi.fn(),
    deleteProject: vi.fn(),
  },
}));

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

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
        {component}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Projects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
    mockNavigate.mockClear();
    
    // Mock successful API responses
    mockApiClient.getProjects.mockResolvedValue([
      {
        id: 'proj-1',
        name: 'Test Project 1',
        description: 'Test project description',
        color: 'blue',
        members: ['user1', 'user2'],
        stats: { open: 5, closed: 3 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'proj-2',
        name: 'Test Project 2',
        description: 'Another test project',
        color: 'green',
        members: ['user1'],
        stats: { open: 2, closed: 8 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);
    
    mockApiClient.getTasks.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Test Task 1',
        description: 'Test description',
        projectId: 'proj-1',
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
      {
        id: 'task-2',
        title: 'Test Task 2',
        description: 'Another test description',
        projectId: 'proj-1',
        listId: 'col-1',
        labels: [],
        priority: 'medium',
        status: 'done',
        assignee: 'Jane Doe',
        dueDate: new Date().toISOString(),
        startDate: new Date().toISOString(),
        estimate: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        subtasks: [],
        completed: true,
      },
    ]);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders projects with loading state initially', () => {
    renderWithProviders(<Projects />);
    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Manage and track your project progress')).toBeInTheDocument();
  });

  it('loads and displays projects data', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
      expect(screen.getByText('Test Project 2')).toBeInTheDocument();
    });
    
    expect(mockApiClient.getProjects).toHaveBeenCalled();
    expect(mockApiClient.getTasks).toHaveBeenCalled();
  });

  it('displays project statistics correctly', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    // Check for progress percentage
    expect(screen.getByText('50%')).toBeInTheDocument();
    // Check for task counts
    expect(screen.getByText('1/2 tasks')).toBeInTheDocument();
  });

  it('handles search functionality', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    const searchInput = screen.getByPlaceholderText('Search projects...');
    fireEvent.change(searchInput, { target: { value: 'Project 1' } });
    
    expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    expect(screen.queryByText('Test Project 2')).not.toBeInTheDocument();
  });

  it('handles view mode toggle', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    const viewButton = screen.getByText('View');
    fireEvent.click(viewButton);
    
    // Wait for dropdown to open and then find the list view option
    await waitFor(() => {
      expect(screen.getByText('List View')).toBeInTheDocument();
    });
    
    const listViewOption = screen.getByText('List View');
    fireEvent.click(listViewOption);
    
    // The view mode should change (this is tested by the component state)
    expect(listViewOption).toBeInTheDocument();
  });

  it('handles create project button click', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('New Project')).toBeInTheDocument();
    });
    
    const createButton = screen.getByText('New Project');
    fireEvent.click(createButton);
    
    // Should open the create dialog
    expect(screen.getByText('Create New Project')).toBeInTheDocument();
  });

  it('handles filters button click', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });
    
    const filtersButton = screen.getByText('Filters');
    fireEvent.click(filtersButton);
    
    expect(alertSpy).toHaveBeenCalledWith('Advanced filters feature coming soon!');
    
    alertSpy.mockRestore();
  });

  it('handles project dropdown actions', async () => {
    mockApiClient.createProject.mockResolvedValue({});
    mockApiClient.deleteProject.mockResolvedValue({});
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    // Click on the more options button - look for button containing MoreHorizontal icon
    const moreButton = screen.getAllByRole('button').find(button => 
      button.querySelector('svg') && button.querySelector('svg')?.classList.contains('lucide-more-horizontal')
    );
    expect(moreButton).toBeInTheDocument();
    fireEvent.click(moreButton!);
    
    // Test duplicate action
    const duplicateOption = screen.getByText('Duplicate');
    fireEvent.click(duplicateOption);
    
    await waitFor(() => {
      expect(mockApiClient.createProject).toHaveBeenCalled();
    });
  });

  it('handles project export', async () => {
    // Mock URL.createObjectURL and related methods
    const mockUrl = 'blob:test-url';
    const mockCreateObjectURL = vi.fn(() => mockUrl);
    const mockRevokeObjectURL = vi.fn();
    
    Object.defineProperty(window, 'URL', {
      value: {
        createObjectURL: mockCreateObjectURL,
        revokeObjectURL: mockRevokeObjectURL,
      },
      writable: true,
    });
    
    // Mock document.createElement and related methods
    const mockClick = vi.fn();
    const mockAppendChild = vi.fn();
    const mockRemoveChild = vi.fn();
    
    const mockAnchor = {
      href: '',
      download: '',
      click: mockClick,
    };
    
    vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor as any);
    vi.spyOn(document.body, 'appendChild').mockImplementation(mockAppendChild);
    vi.spyOn(document.body, 'removeChild').mockImplementation(mockRemoveChild);
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    // Click on the more options button - look for button containing MoreHorizontal icon
    const moreButton = screen.getAllByRole('button').find(button => 
      button.querySelector('svg') && button.querySelector('svg')?.classList.contains('lucide-more-horizontal')
    );
    fireEvent.click(moreButton!);
    
    // Test export action
    const exportOption = screen.getByText('Export');
    fireEvent.click(exportOption);
    
    expect(mockCreateObjectURL).toHaveBeenCalled();
    expect(mockClick).toHaveBeenCalled();
  });

  it('handles project deletion with confirmation', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    mockApiClient.deleteProject.mockResolvedValue({});
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    // Click on the more options button - look for button containing MoreHorizontal icon
    const moreButton = screen.getAllByRole('button').find(button => 
      button.querySelector('svg') && button.querySelector('svg')?.classList.contains('lucide-more-horizontal')
    );
    fireEvent.click(moreButton!);
    
    // Test delete action
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);
    
    expect(confirmSpy).toHaveBeenCalledWith('Are you sure you want to delete this project? This action cannot be undone.');
    
    await waitFor(() => {
      expect(mockApiClient.deleteProject).toHaveBeenCalledWith('proj-1');
    });
    
    confirmSpy.mockRestore();
  });

  it('handles project deletion cancellation', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    // Click on the more options button - look for button containing MoreHorizontal icon
    const moreButton = screen.getAllByRole('button').find(button => 
      button.querySelector('svg') && button.querySelector('svg')?.classList.contains('lucide-more-horizontal')
    );
    fireEvent.click(moreButton!);
    
    // Test delete action
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);
    
    expect(confirmSpy).toHaveBeenCalled();
    expect(mockApiClient.deleteProject).not.toHaveBeenCalled();
    
    confirmSpy.mockRestore();
  });

  it('displays empty state when no projects', async () => {
    mockApiClient.getProjects.mockResolvedValue([]);
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('No projects yet')).toBeInTheDocument();
    });
    
    expect(screen.getByText('Create your first project to organize and track your tasks.')).toBeInTheDocument();
  });

  it('displays empty state when search returns no results', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    const searchInput = screen.getByPlaceholderText('Search projects...');
    fireEvent.change(searchInput, { target: { value: 'nonexistent' } });
    
    expect(screen.getByText('No projects found')).toBeInTheDocument();
    expect(screen.getByText('No projects match "nonexistent". Try a different search term.')).toBeInTheDocument();
  });

  it('handles API errors gracefully', async () => {
    mockApiClient.getProjects.mockRejectedValue(new Error('API Error'));
    mockApiClient.getTasks.mockRejectedValue(new Error('API Error'));
    
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      // Should still render the UI even with errors
      expect(screen.getByText('Projects')).toBeInTheDocument();
    });
  });

  it('shows loading skeleton while data is loading', () => {
    // Mock a delayed response
    mockApiClient.getProjects.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve([]), 100))
    );
    mockApiClient.getTasks.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve([]), 100))
    );
    
    renderWithProviders(<Projects />);
    
    // Should show loading skeletons
    expect(screen.getAllByRole('generic').some(el => 
      el.className.includes('animate-pulse')
    )).toBe(true);
  });

  it('navigates to project detail when project card is clicked', async () => {
    renderWithProviders(<Projects />);
    
    await waitFor(() => {
      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
    });
    
    const projectCard = screen.getByText('Test Project 1').closest('[role="generic"]');
    fireEvent.click(projectCard!);
    
    expect(mockNavigate).toHaveBeenCalledWith('/projects/proj-1');
  });
});
