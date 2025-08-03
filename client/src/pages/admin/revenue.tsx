import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, TrendingDown, Users, Bot, MessageSquare, Coins, CreditCard } from "lucide-react";

export default function AdminRevenue() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [timeRange, setTimeRange] = useState("30days");

  const { data: revenue, isLoading: revenueLoading } = useQuery({
    queryKey: ['/api/admin/revenue'],
    enabled: isAuthenticated && user?.role === "admin",
  });

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['/api/admin/users'],
    enabled: isAuthenticated && user?.role === "admin",
  });

  const { data: marketplaceItems, isLoading: itemsLoading } = useQuery({
    queryKey: ['/api/marketplace'],
    enabled: isAuthenticated && user?.role === "admin",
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

  const isLoading = revenueLoading || usersLoading || itemsLoading;

  // Calculate metrics
  const totalRevenue = revenue?.totalRevenue || 0;
  const platformShare = totalRevenue * 0.2; // 20% platform fee
  const creatorShare = totalRevenue * 0.8; // 80% to creators
  
  const premiumUsers = users?.filter((u: any) => u.plan !== 'free').length || 0;
  const totalUsers = users?.length || 0;
  const conversionRate = totalUsers > 0 ? (premiumUsers / totalUsers * 100).toFixed(1) : "0.0";

  const topItems = marketplaceItems?.slice(0, 5).sort((a: any, b: any) => b.totalSales - a.totalSales) || [];

  const revenueStats = [
    {
      title: "Total Revenue",
      value: `₹${totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      iconColor: "text-green-600",
      bgColor: "bg-green-100",
      change: "+15.3%",
      changeType: "increase" as const,
    },
    {
      title: "Platform Share",
      value: `₹${platformShare.toLocaleString()}`,
      icon: CreditCard,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-100",
      change: "+12.8%",
      changeType: "increase" as const,
    },
    {
      title: "Creator Earnings",
      value: `₹${creatorShare.toLocaleString()}`,
      icon: Users,
      iconColor: "text-purple-600",
      bgColor: "bg-purple-100",
      change: "+16.2%",
      changeType: "increase" as const,
    },
    {
      title: "Premium Users",
      value: `${premiumUsers}/${totalUsers}`,
      icon: TrendingUp,
      iconColor: "text-orange-600",
      bgColor: "bg-orange-100",
      change: `${conversionRate}%`,
      changeType: "rate" as const,
    },
  ];

  const monthlyData = [
    { month: "Jan", revenue: 15420, users: 45 },
    { month: "Feb", revenue: 18650, users: 52 },
    { month: "Mar", revenue: 22100, users: 61 },
    { month: "Apr", revenue: 19800, users: 58 },
    { month: "May", revenue: 25600, users: 71 },
    { month: "Jun", revenue: 28900, users: 83 },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="Revenue Dashboard"
          subtitle="Monitor platform revenue, creator earnings, and financial metrics"
        />
        
        <main className="p-6 space-y-6">
          {/* Time Range Selector */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Financial Overview</h2>
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select time range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7days">Last 7 days</SelectItem>
                <SelectItem value="30days">Last 30 days</SelectItem>
                <SelectItem value="90days">Last 90 days</SelectItem>
                <SelectItem value="1year">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Revenue Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {revenueStats.map((stat) => (
              <Card key={stat.title}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      {isLoading ? (
                        <Skeleton className="h-8 w-24 mt-2" />
                      ) : (
                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                      )}
                    </div>
                    <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                      <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-sm">
                    {stat.changeType === "increase" ? (
                      <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
                    ) : stat.changeType === "decrease" ? (
                      <TrendingDown className="h-4 w-4 text-red-600 mr-1" />
                    ) : (
                      <Users className="h-4 w-4 text-blue-600 mr-1" />
                    )}
                    <span className={stat.changeType === "decrease" ? "text-red-600" : "text-green-600"}>
                      {stat.change}
                    </span>
                    <span className="text-gray-600 ml-2">
                      {stat.changeType === "rate" ? "conversion rate" : "from last month"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="h-5 w-5 mr-2" />
                  Revenue Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-end justify-between p-4 bg-gray-50 rounded-lg">
                  {monthlyData.map((data, index) => (
                    <div key={data.month} className="flex flex-col items-center space-y-2">
                      <div 
                        className="bg-blue-500 rounded-t w-8"
                        style={{ 
                          height: `${(data.revenue / Math.max(...monthlyData.map(d => d.revenue))) * 180}px`,
                          minHeight: "20px"
                        }}
                      />
                      <span className="text-xs text-gray-600">{data.month}</span>
                      <span className="text-xs font-medium">₹{(data.revenue / 1000).toFixed(0)}k</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  User Growth
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-end justify-between p-4 bg-gray-50 rounded-lg">
                  {monthlyData.map((data, index) => (
                    <div key={data.month} className="flex flex-col items-center space-y-2">
                      <div 
                        className="bg-green-500 rounded-t w-8"
                        style={{ 
                          height: `${(data.users / Math.max(...monthlyData.map(d => d.users))) * 180}px`,
                          minHeight: "20px"
                        }}
                      />
                      <span className="text-xs text-gray-600">{data.month}</span>
                      <span className="text-xs font-medium">{data.users}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Performing Items */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Items</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <Skeleton className="w-10 h-10 rounded" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-48 mb-2" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))}
                </div>
              ) : topItems.length === 0 ? (
                <div className="text-center py-8">
                  <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500">No sales data available</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topItems.map((item: any, index: number) => (
                    <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-gray-50">
                      <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full">
                        <span className="text-sm font-bold text-gray-600">#{index + 1}</span>
                      </div>
                      
                      <div className={`w-10 h-10 ${item.itemType === 'agent' ? 'bg-blue-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                        {item.itemType === 'agent' ? (
                          <Bot className="h-5 w-5 text-blue-600" />
                        ) : (
                          <MessageSquare className="h-5 w-5 text-purple-600" />
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="font-medium text-gray-900">{item.name}</p>
                          <Badge variant={item.itemType === 'agent' ? 'default' : 'secondary'}>
                            {item.itemType}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {item.totalSales} sales • Creator {item.creatorId.slice(0, 8)}...
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <p className="font-medium text-gray-900">
                          ₹{((item.price || 0) * item.totalSales).toLocaleString()}
                        </p>
                        <p className="text-sm text-gray-500">
                          Platform: ₹{((item.price || 0) * item.totalSales * 0.2).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Revenue Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Sources</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Coins className="h-5 w-5 text-blue-600" />
                      <span className="font-medium">Token Sales</span>
                    </div>
                    <span className="font-bold">₹{Math.round(totalRevenue * 0.6).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <CreditCard className="h-5 w-5 text-green-600" />
                      <span className="font-medium">Marketplace Sales</span>
                    </div>
                    <span className="font-bold">₹{Math.round(totalRevenue * 0.3).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Users className="h-5 w-5 text-purple-600" />
                      <span className="font-medium">Subscriptions</span>
                    </div>
                    <span className="font-bold">₹{Math.round(totalRevenue * 0.1).toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Platform Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Average Order Value</span>
                    <span className="font-bold">₹{Math.round(totalRevenue / Math.max(topItems.reduce((sum: number, item: any) => sum + item.totalSales, 0), 1)).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Monthly Recurring Revenue</span>
                    <span className="font-bold">₹{Math.round(totalRevenue * 0.3).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Creator Success Rate</span>
                    <span className="font-bold">
                      {marketplaceItems?.length > 0 
                        ? Math.round((marketplaceItems.filter((item: any) => item.totalSales > 0).length / marketplaceItems.length) * 100)
                        : 0}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Platform Fee Rate</span>
                    <span className="font-bold">20%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
