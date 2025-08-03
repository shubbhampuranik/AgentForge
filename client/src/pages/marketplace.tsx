import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, MessageSquare, Star, Search, Filter, ShoppingCart } from "lucide-react";
import type { MarketplaceItem } from "@shared/schema";

export default function Marketplace() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: items, isLoading, error } = useQuery({
    queryKey: ['/api/marketplace'],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (typeFilter !== 'all') params.append('type', typeFilter);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      
      const response = await apiRequest("GET", `/api/marketplace?${params.toString()}`);
      return response.json();
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: async (itemId: string) => {
      await apiRequest("POST", `/api/marketplace/${itemId}/purchase`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({
        title: "Purchase Successful",
        description: "Item has been added to your account",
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
        title: "Purchase Failed",
        description: "Failed to complete purchase. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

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

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="Marketplace"
          subtitle="Discover and purchase AI agents and assistants from our community"
        />
        
        <main className="p-6">
          {/* Search and Filters */}
          <div className="mb-6 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search agents and assistants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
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

          {/* Marketplace Items */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(9)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full mb-4" />
                    <Skeleton className="h-8 w-1/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Failed to load marketplace items</p>
            </div>
          ) : !items || items.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No items found</h3>
              <p className="text-gray-500">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(items as MarketplaceItem[]).map((item) => (
                <Card key={item.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <Badge className={getItemBadgeColor(item.itemType)} variant="secondary">
                        <div className="flex items-center space-x-1">
                          {getItemIcon(item.itemType)}
                          <span>{item.itemType === 'agent' ? 'AI Agent' : 'Assistant'}</span>
                        </div>
                      </Badge>
                      {item.rating && Number(item.rating) > 0 && (
                        <div className="flex items-center text-yellow-500">
                          <Star className="h-4 w-4 fill-current" />
                          <span className="text-sm text-gray-600 ml-1">{Number(item.rating).toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    <CardTitle className="text-lg">{item.name}</CardTitle>
                    <CardDescription>
                      {item.description || "No description available"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {item.tags.slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {item.tags.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{item.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between">
                      {item.tokenCost && item.tokenCost > 0 ? (
                        <div className="flex flex-col">
                          <span className="text-lg font-bold text-gray-900">{item.tokenCost} tokens</span>
                          {item.price && Number(item.price) > 0 && (
                            <span className="text-sm text-gray-500">₹{Number(item.price).toFixed(2)}</span>
                          )}
                        </div>
                      ) : item.price && Number(item.price) > 0 ? (
                        <span className="text-lg font-bold text-gray-900">₹{Number(item.price).toFixed(2)}</span>
                      ) : (
                        <span className="text-lg font-bold text-green-600">Free</span>
                      )}
                      
                      <Button
                        onClick={() => purchaseMutation.mutate(item.id)}
                        disabled={purchaseMutation.isPending}
                        size="sm"
                      >
                        {purchaseMutation.isPending ? "Purchasing..." : "Purchase"}
                      </Button>
                    </div>
                    
                    {item.totalSales > 0 && (
                      <div className="text-xs text-gray-500 mt-2">
                        {item.totalSales} sales
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
