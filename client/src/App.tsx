import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Workspaces from "@/pages/workspaces";
import Agents from "@/pages/agents";
import Assistants from "@/pages/assistants";
import Marketplace from "@/pages/marketplace";
import Templates from "@/pages/templates";
import AgentBuilder from "@/pages/agent-builder";
import AssistantBuilder from "@/pages/assistant-builder";
import FlowBuilder from "@/components/agent/flow-builder";
import Tokens from "@/pages/tokens";
import Analytics from "@/pages/analytics";
import Settings from "@/pages/settings";
import AdminUsers from "@/pages/admin/users";
import AdminContent from "@/pages/admin/content";
import AdminRevenue from "@/pages/admin/revenue";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/workspaces" component={Workspaces} />
          <Route path="/agents" component={Agents} />
          <Route path="/agents/builder" component={AgentBuilder} />
          <Route path="/agents/builder/:id" component={AgentBuilder} />
          <Route path="/agents/:id" component={FlowBuilder} />
          <Route path="/assistants" component={Assistants} />
          <Route path="/assistants/builder" component={AssistantBuilder} />
          <Route path="/assistants/builder/:id" component={AssistantBuilder} />
          <Route path="/marketplace" component={Marketplace} />
          <Route path="/templates" component={Templates} />
          <Route path="/tokens" component={Tokens} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/settings" component={Settings} />
          <Route path="/admin/users" component={AdminUsers} />
          <Route path="/admin/content" component={AdminContent} />
          <Route path="/admin/revenue" component={AdminRevenue} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
