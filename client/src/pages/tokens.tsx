import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Coins, CreditCard, TrendingUp, TrendingDown, Plus, ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { TokenTransaction } from "@shared/schema";

export default function Tokens() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [purchaseAmount, setPurchaseAmount] = useState(500);

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ['/api/tokens/transactions'],
    enabled: isAuthenticated,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (amount: number) => {
      const response = await apiRequest("POST", "/api/tokens/purchase", { 
        amount, 
        paymentMethod: "stripe" 
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tokens/transactions'] });
      toast({
        title: "Purchase Successful",
        description: `${purchaseAmount} tokens added to your account`,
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
        description: "Failed to purchase tokens. Please try again.",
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

  if (!isAuthenticated) {
    return null;
  }

  const tokenPackages = [
    { tokens: 500, price: 499, popular: false },
    { tokens: 1000, price: 899, popular: true },
    { tokens: 2500, price: 1999, popular: false },
    { tokens: 5000, price: 3499, popular: false },
  ];

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'purchase':
        return <ArrowUpRight className="h-4 w-4 text-green-600" />;
      case 'usage':
        return <ArrowDownRight className="h-4 w-4 text-red-600" />;
      case 'earning':
        return <TrendingUp className="h-4 w-4 text-blue-600" />;
      case 'refund':
        return <TrendingUp className="h-4 w-4 text-gray-600" />;
      default:
        return <Coins className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'purchase':
      case 'earning':
      case 'refund':
        return 'text-green-600';
      case 'usage':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="Tokens & Billing"
          subtitle="Manage your token balance and purchase history"
        />
        
        <main className="p-6 space-y-6">
          {/* Token Balance Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Current Balance</p>
                    <p className="text-2xl font-bold text-gray-900">{user?.tokenBalance || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Coins className="h-6 w-6 text-yellow-600" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-sm text-gray-600">
                    ≈ ₹{Math.round((user?.tokenBalance || 0) * 1.5)} value
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Plan</p>
                    <p className="text-2xl font-bold text-gray-900 capitalize">{user?.plan || "Free"}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <CreditCard className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
                <div className="mt-4">
                  <Badge variant="outline" className="text-xs">
                    Active
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">This Month</p>
                    <p className="text-2xl font-bold text-gray-900">245</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-sm text-green-600">Tokens used</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Token Packages */}
          <Card>
            <CardHeader>
              <CardTitle>Purchase Tokens</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {tokenPackages.map((pkg) => (
                  <div
                    key={pkg.tokens}
                    className={`relative border rounded-lg p-4 cursor-pointer transition-colors ${
                      purchaseAmount === pkg.tokens
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    } ${pkg.popular ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => setPurchaseAmount(pkg.tokens)}
                  >
                    {pkg.popular && (
                      <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-primary">
                        Popular
                      </Badge>
                    )}
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{pkg.tokens}</div>
                      <div className="text-sm text-gray-600 mb-2">tokens</div>
                      <div className="text-lg font-semibold text-primary">₹{pkg.price}</div>
                      <div className="text-xs text-gray-500">
                        ₹{(pkg.price / pkg.tokens).toFixed(2)} per token
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Selected: {purchaseAmount} tokens</p>
                  <p className="text-lg font-semibold">
                    Total: ₹{tokenPackages.find(p => p.tokens === purchaseAmount)?.price || 0}
                  </p>
                </div>
                <Button
                  onClick={() => purchaseMutation.mutate(purchaseAmount)}
                  disabled={purchaseMutation.isPending}
                  size="lg"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {purchaseMutation.isPending ? "Processing..." : "Purchase Tokens"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Transaction History */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              {transactionsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-1/2 mb-2" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))}
                </div>
              ) : !transactions || transactions.length === 0 ? (
                <div className="text-center py-8">
                  <Coins className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500">No transactions yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(transactions as TokenTransaction[]).map((transaction) => (
                    <div key={transaction.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                        {getTransactionIcon(transaction.type)}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {transaction.description || transaction.type}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(transaction.createdAt!).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${getTransactionColor(transaction.type)}`}>
                          {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                        </p>
                        <p className="text-xs text-gray-500">
                          Balance: {transaction.balanceAfter}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
