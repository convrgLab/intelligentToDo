import { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Inbox, 
  FolderOpen, 
  Bot, 
  Settings,
  ChevronRight,
  Plus
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api-client";
import { Project } from "@/lib/mock-data";
import ProjectCreateDialog from "@/components/dialogs/ProjectCreateDialog";

const mainNavItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Inbox", url: "/inbox", icon: Inbox },
  { title: "Projects", url: "/projects", icon: FolderOpen },
  { title: "AI Assistant", url: "/assistant", icon: Bot },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const currentPath = location.pathname;
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  // Add custom event listener to refresh projects when new ones are created
  useEffect(() => {
    const handleProjectCreated = () => {
      console.log("Project created, refreshing sidebar projects...");
      loadProjects();
    };
    
    window.addEventListener('projectCreated', handleProjectCreated);
    return () => window.removeEventListener('projectCreated', handleProjectCreated);
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const projectsData = await apiClient.getProjects();
      setProjects(projectsData);
    } catch (error) {
      console.error("Failed to load projects:", error);
    } finally {
      setLoading(false);
    }
  };

  const isActive = (path: string) => {
    if (path === "/projects") {
      return currentPath === "/projects" || currentPath.startsWith("/projects/");
    }
    return currentPath === path;
  };

  const getNavClass = (path: string) => {
    const active = isActive(path);
    return `flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
      active 
        ? "bg-primary text-primary-foreground font-medium" 
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
    }`;
  };

  return (
    <Sidebar className={collapsed ? "w-16" : "w-64"} collapsible="icon">
      <SidebarContent className="p-4">
        {/* Logo */}
        <div className="mb-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
              <Bot className="h-4 w-4 text-white" />
            </div>
            {!collapsed && (
              <span className="text-lg font-semibold bg-gradient-primary bg-clip-text text-transparent">
                Intelligent Todo
              </span>
            )}
          </div>
        </div>

        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} className={getNavClass(item.url)}>
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Projects Section */}
        {!collapsed && (
          <SidebarGroup>
            <SidebarGroupLabel className="flex items-center justify-between">
              <button
                onClick={() => setProjectsExpanded(!projectsExpanded)}
                className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <ChevronRight 
                  className={`h-3 w-3 transition-transform ${projectsExpanded ? 'rotate-90' : ''}`} 
                />
                Projects
              </button>
              <Button 
                size="sm" 
                variant="ghost" 
                className="h-6 w-6 p-0"
                onClick={() => setShowCreateDialog(true)}
                title="Create new project"
              >
                <Plus className="h-3 w-3" />
              </Button>
            </SidebarGroupLabel>
            
            {projectsExpanded && (
              <SidebarGroupContent>
                <SidebarMenu>
                  {loading ? (
                    <SidebarMenuItem>
                      <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground">
                        <div className="h-2 w-2 rounded-full bg-muted animate-pulse" />
                        <span>Loading projects...</span>
                      </div>
                    </SidebarMenuItem>
                  ) : projects.length === 0 ? (
                    <SidebarMenuItem>
                      <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground">
                        <div className="h-2 w-2 rounded-full bg-muted" />
                        <span>No projects yet</span>
                      </div>
                    </SidebarMenuItem>
                  ) : (
                    projects.map((project) => (
                      <SidebarMenuItem key={project.id}>
                        <SidebarMenuButton asChild>
                          <NavLink 
                            to={`/projects/${project.id}`}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                              currentPath === `/projects/${project.id}`
                                ? "bg-muted text-foreground font-medium"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                          >
                            <div 
                              className={`h-2 w-2 rounded-full bg-${project.color}-500`}
                            />
                            <span className="truncate">{project.name}</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
        </SidebarGroup>
      )}
    </SidebarContent>
    
    {/* Project Create Dialog */}
    <ProjectCreateDialog
      open={showCreateDialog}
      onOpenChange={setShowCreateDialog}
      onProjectCreated={() => {
        loadProjects();
        setShowCreateDialog(false);
      }}
    />
  </Sidebar>
  );
}