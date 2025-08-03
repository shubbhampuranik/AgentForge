import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Bell, Shield, CreditCard, Settings as SettingsIcon, Save } from "lucide-react";

export default function Settings() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    email: "",
    plan: "",
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    marketplaceUpdates: true,
    usageAlerts: false,
    weeklyReports: true,
  });

  const [preferences, setPreferences] = useState({
    theme: "light",
    language: "en",
    timezone: "UTC",
  });

  useEffect(() => {
    if (user) {
      setProfile({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        plan: user.plan || "free",
      });
    }
  }, [user]);

  const handleSaveProfile = () => {
    // In a real app, this would make an API call to update the user profile
    toast({
      title: "Profile Updated",
      description: "Your profile has been updated successfully.",
    });
  };

  const handleSaveNotifications = () => {
    // In a real app, this would make an API call to update notification preferences
    toast({
      title: "Preferences Updated",
      description: "Your notification preferences have been updated.",
    });
  };

  const handleDeleteAccount = () => {
    // In a real app, this would show a confirmation dialog and handle account deletion
    toast({
      title: "Account Deletion",
      description: "Please contact support to delete your account.",
      variant: "destructive",
    });
  };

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

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="Settings"
          subtitle="Manage your account preferences and security settings"
        />
        
        <main className="p-6">
          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="billing">Billing</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Profile Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center space-x-4">
                    <Avatar className="w-20 h-20">
                      <AvatarImage src={user?.profileImageUrl || ""} alt="Profile" />
                      <AvatarFallback className="text-lg">
                        {profile.firstName?.[0] || profile.email?.[0] || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-lg font-medium">Profile Picture</h3>
                      <p className="text-sm text-gray-500">Update your avatar from your authentication provider</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={profile.firstName}
                        onChange={(e) => setProfile(prev => ({ ...prev, firstName: e.target.value }))}
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={profile.lastName}
                        onChange={(e) => setProfile(prev => ({ ...prev, lastName: e.target.value }))}
                        placeholder="Enter your last name"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profile.email}
                      disabled
                      className="bg-gray-50"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Email cannot be changed. Please contact support if needed.
                    </p>
                  </div>

                  <div>
                    <Label>Current Plan</Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded-lg">
                      <p className="font-medium capitalize">{profile.plan} Plan</p>
                      <p className="text-sm text-gray-500">
                        {profile.plan === "free" 
                          ? "Upgrade to access more features" 
                          : "Thank you for being a premium user"}
                      </p>
                    </div>
                  </div>

                  <Button onClick={handleSaveProfile}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Notification Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">Email Notifications</h4>
                        <p className="text-sm text-gray-500">Receive notifications via email</p>
                      </div>
                      <Switch
                        checked={notifications.emailNotifications}
                        onCheckedChange={(checked) => 
                          setNotifications(prev => ({ ...prev, emailNotifications: checked }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">Marketplace Updates</h4>
                        <p className="text-sm text-gray-500">Get notified about new marketplace items</p>
                      </div>
                      <Switch
                        checked={notifications.marketplaceUpdates}
                        onCheckedChange={(checked) => 
                          setNotifications(prev => ({ ...prev, marketplaceUpdates: checked }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">Usage Alerts</h4>
                        <p className="text-sm text-gray-500">Alerts when you're running low on tokens</p>
                      </div>
                      <Switch
                        checked={notifications.usageAlerts}
                        onCheckedChange={(checked) => 
                          setNotifications(prev => ({ ...prev, usageAlerts: checked }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">Weekly Reports</h4>
                        <p className="text-sm text-gray-500">Weekly summary of your agent performance</p>
                      </div>
                      <Switch
                        checked={notifications.weeklyReports}
                        onCheckedChange={(checked) => 
                          setNotifications(prev => ({ ...prev, weeklyReports: checked }))
                        }
                      />
                    </div>
                  </div>

                  <Button onClick={handleSaveNotifications}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Preferences
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="billing" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Billing & Subscription
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium mb-2">Current Plan</h4>
                      <div className="p-4 border rounded-lg">
                        <p className="font-medium capitalize">{profile.plan} Plan</p>
                        <p className="text-sm text-gray-500">
                          {profile.plan === "free" ? "Free forever" : "Billed monthly"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Token Balance</h4>
                      <div className="p-4 border rounded-lg">
                        <p className="font-medium">{user?.tokenBalance || 0} tokens</p>
                        <p className="text-sm text-gray-500">
                          ≈ ₹{Math.round((user?.tokenBalance || 0) * 1.5)} value
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Upgrade Plan</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {["pro", "enterprise"].map((plan) => (
                        <div key={plan} className="border rounded-lg p-4">
                          <h5 className="font-medium capitalize">{plan}</h5>
                          <p className="text-sm text-gray-500 mb-2">
                            {plan === "pro" ? "For growing businesses" : "For large teams"}
                          </p>
                          <p className="text-lg font-bold">
                            {plan === "pro" ? "₹999/mo" : "₹2999/mo"}
                          </p>
                          <Button className="w-full mt-2" variant="outline">
                            {profile.plan === plan ? "Current Plan" : "Upgrade"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Security & Privacy
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h4 className="font-medium mb-2">Authentication</h4>
                    <p className="text-sm text-gray-500 mb-4">
                      Your account is secured through our authentication provider. 
                      Password and security settings are managed there.
                    </p>
                    <Button variant="outline" onClick={() => window.location.href = "/api/logout"}>
                      Sign Out
                    </Button>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium mb-2">Data & Privacy</h4>
                    <div className="space-y-3">
                      <Button variant="outline" className="w-full justify-start">
                        Download My Data
                      </Button>
                      <Button variant="outline" className="w-full justify-start">
                        Privacy Settings
                      </Button>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium mb-2 text-red-600">Danger Zone</h4>
                    <p className="text-sm text-gray-500 mb-4">
                      Irreversible and destructive actions.
                    </p>
                    <Button 
                      variant="destructive" 
                      onClick={handleDeleteAccount}
                      className="w-full"
                    >
                      Delete Account
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
