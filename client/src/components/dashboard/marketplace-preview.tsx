import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, Bot, MessageSquare } from "lucide-react";
import type { MarketplaceItem } from "@shared/schema";

export default function MarketplacePreview() {
  const [, setLocation] = useLocation();

  const { data: items, isLoading } = useQuery({
    queryKey: ['/api/marketplace'],
  });

  const trendingItems = (items as MarketplaceItem[])?.slice(0, 3) || [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Trending in Marketplace</CardTitle>
          <Button variant="link" onClick={() => setLocation("/marketplace")}>
            View All →
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="marketplace-card">
                <Skeleton className="h-4 w-1/3 mb-2" />
                <Skeleton className="h-5 w-3/4 mb-1" />
                <Skeleton className="h-12 w-full mb-3" />
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-8 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : trendingItems.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No marketplace items available yet</p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => setLocation("/marketplace")}
            >
              Explore Marketplace
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trendingItems.map((item) => (
              <div key={item.id} className="marketplace-card">
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge 
                      variant="secondary"
                      className={item.itemType === 'agent' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}
                    >
                      {item.itemType === 'agent' ? (
                        <>
                          <Bot className="h-3 w-3 mr-1" />
                          AI Agent
                        </>
                      ) : (
                        <>
                          <MessageSquare className="h-3 w-3 mr-1" />
                          Assistant
                        </>
                      )}
                    </Badge>
                    {item.rating && Number(item.rating) > 0 && (
                      <div className="flex items-center text-yellow-500">
                        <Star className="h-3 w-3 fill-current" />
                        <span className="text-xs text-gray-600 ml-1">{Number(item.rating).toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="font-semibold text-gray-900 mb-1">{item.name}</h4>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {item.description || "No description available"}
                  </p>
                  <div className="flex items-center justify-between">
                    {item.tokenCost && item.tokenCost > 0 ? (
                      <span className="text-lg font-bold text-gray-900">{item.tokenCost} tokens</span>
                    ) : item.price && Number(item.price) > 0 ? (
                      <span className="text-lg font-bold text-gray-900">₹{Number(item.price).toFixed(0)}</span>
                    ) : (
                      <span className="text-lg font-bold text-green-600">Free</span>
                    )}
                    <Button size="sm" variant={Number(item.price) === 0 ? "outline" : "default"}>
                      {Number(item.price) === 0 ? "Clone" : "Purchase"}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
