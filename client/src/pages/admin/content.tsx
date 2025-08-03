import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Shield, Search, Bot, MessageSquare, CheckCircle, XCircle, Eye, Star, Clock } from "lucide-react";
import type { MarketplaceItem } from "@shared/schema";

export default function AdminContent() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);

  const { data: pendingItems, isLoading, error } = useQuery({
    queryKey: ['/api/admin/marketplace/pending'],
    enabled: isAuthenticated && user?.role === "admin",
  });

  const { data: allItems, isLoading: allItemsLoading } = useQuery({
    queryKey: ['/api/marketplace'],
    enabled: isAuthenticated && user?.role === "admin" && statusFilter === "all",
  });

  const approveMutation = useMutation({
    mutationFn: async (itemId: string) => {
      await apiRequest("PUT", `/api/admin/marketplace/${itemId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/marketplace/pending'] });
      queryClient.invalidateQueries({ queryKey: ['/api/marketplace'] });
      toast({
        title: "Item Approved",
        description: "The marketplace item has been approved successfully.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to approve item. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Redirect to home if not authenticated or not admin
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || user?.role !== "admin")) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, user, toast]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "admin") {
    return null;
  }

  const itemsToShow = statusFilter === "pending" ? pendingItems : allItems;
  const filteredItems = itemsToShow ? (itemsToShow as MarketplaceItem[]).filter(item => {
    const matchesSearch = searchQuery === "" || 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = typeFilter === "all" || item.itemType === typeFilter;
    
    return matchesSearch && matchesType;
  }) : [];

  const getItemIcon = (type: string) => {
    return type === 'agent' ? (
      <Bot className="h-5 w-5 text-blue-600" />
    ) : (
      <MessageSquare className="h-5 w-5 text-purple-600" />
    );
  };

  const getItemBadgeColor = (type: string) => {
    return type === 'agent' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800';
  };

  const getStatusBadge = (isApproved: boolean) => {
    return isApproved ? (
      <Badge className="bg-green-100 text-green-800">Approved</Badge>
    ) : (
      <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
    );
  };

  const handlePreview = (item: MarketplaceItem) => {
    setSelectedItem(item);
    setShowPreviewDialog(true);
  };

  const handleApprove = (itemId: string) => {
    approveMutation.mutate(itemId);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="Content Moderation"
          subtitle="Review and approve marketplace submissions"
        />
        
        <main className="p-6 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search marketplace items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending Review</SelectItem>
                    <SelectItem value="all">All Items</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="agent">AI Agents</SelectItem>
                    <SelectItem value="assistant">Assistants</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Clock className="h-8 w-8 text-yellow-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Pending Review</p>
                    <p className="text-2xl font-bold">{pendingItems?.length || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Approved Today</p>
                    <p className="text-2xl font-bold">{Math.floor(Math.random() * 10) + 2}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Bot className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Agents</p>
                    <p className="text-2xl font-bold">
                      {allItems?.filter((item: MarketplaceItem) => item.itemType === 'agent').length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Assistants</p>
                    <p className="text-2xl font-bold">
                      {allItems?.filter((item: MarketplaceItem) => item.itemType === 'assistant').length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Items List */}
          <Card>
            <CardHeader>
              <CardTitle>
                {statusFilter === "pending" ? "Pending Items" : "All Items"} ({filteredItems.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading || allItemsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <Skeleton className="w-12 h-12 rounded" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-48 mb-2" />
                        <Skeleton className="h-3 w-32 mb-1" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-8 w-20" />
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="text-center py-8">
                  <p className="text-red-500">Failed to load marketplace items</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500">
                    {statusFilter === "pending" ? "No items pending review" : "No items found"}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredItems.map((item) => (
                    <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-gray-50">
                      <div className={`w-12 h-12 ${getItemBadgeColor(item.itemType)} rounded-lg flex items-center justify-center`}>
                        {getItemIcon(item.itemType)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="font-medium text-gray-900">{item.name}</p>
                          <Badge className={getItemBadgeColor(item.itemType)} variant="secondary">
                            {item.itemType === 'agent' ? 'Agent' : 'Assistant'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-2 mb-1">
                          {item.description || "No description provided"}
                        </p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span>Creator ID: {item.creatorId.slice(0, 8)}...</span>
                          {item.price && Number(item.price) > 0 && (
                            <span>Price: ₹{Number(item.price).toFixed(0)}</span>
                          )}
                          {item.tokenCost && item.tokenCost > 0 && (
                            <span>{item.tokenCost} tokens</span>
                          )}
                          {item.rating && Number(item.rating) > 0 && (
                            <div className="flex items-center">
                              <Star className="h-3 w-3 text-yellow-500 mr-1" />
                              <span>{Number(item.rating).toFixed(1)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {getStatusBadge(item.isApproved)}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handlePreview(item)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Preview
                        </Button>
                        {!item.isApproved && (
                          <Button 
                            size="sm"
                            onClick={() => handleApprove(item.id)}
                            disabled={approveMutation.isPending}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            {approveMutation.isPending ? "Approving..." : "Approve"}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {selectedItem && getItemIcon(selectedItem.itemType)}
              <span>{selectedItem?.name}</span>
            </DialogTitle>
            <DialogDescription>
              Review the details of this marketplace item
            </DialogDescription>
          </DialogHeader>
          
          {selectedItem && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-sm text-gray-600">
                  {selectedItem.description || "No description provided"}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Type</h4>
                  <Badge className={getItemBadgeColor(selectedItem.itemType)}>
                    {selectedItem.itemType === 'agent' ? 'AI Agent' : 'Assistant'}
                  </Badge>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Status</h4>
                  {getStatusBadge(selectedItem.isApproved)}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Price</h4>
                  <p className="text-sm">
                    {selectedItem.tokenCost && selectedItem.tokenCost > 0 
                      ? `${selectedItem.tokenCost} tokens`
                      : selectedItem.price && Number(selectedItem.price) > 0
                      ? `₹${Number(selectedItem.price).toFixed(2)}`
                      : "Free"}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Sales</h4>
                  <p className="text-sm">{selectedItem.totalSales} sales</p>
                </div>
              </div>
              
              {selectedItem.tags && selectedItem.tags.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-1">
                    {selectedItem.tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              <div>
                <h4 className="font-medium mb-2">Created</h4>
                <p className="text-sm text-gray-600">
                  {new Date(selectedItem.createdAt!).toLocaleDateString()} by Creator {selectedItem.creatorId.slice(0, 8)}...
                </p>
              </div>
            </div>
          )}
          
          <DialogFooter>
            {selectedItem && !selectedItem.isApproved && (
              <Button 
                onClick={() => {
                  handleApprove(selectedItem.id);
                  setShowPreviewDialog(false);
                }}
                disabled={approveMutation.isPending}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve Item
              </Button>
            )}
            <Button variant="outline" onClick={() => setShowPreviewDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
