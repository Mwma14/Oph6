import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { 
  Star, 
  ChevronDown, 
  ShoppingBag, 
  CreditCard, 
  FileText, 
  HelpCircle,
  User,
  MessageCircle,
  LogOut,
  Shield,
  ArrowLeft,
  Upload,
  Check,
  AlertCircle,
  Info
} from "lucide-react";
import { User as SupabaseUser, Session } from "@supabase/supabase-js";
import { creditRequestSchema, defaultCreditPackages, mmkToCredits, formatMmk, formatCredits } from "@/lib/schemas";
import type { CreditRequestForm, PaymentMethod } from "@/lib/schemas";
import Store from "@/pages/Store";

interface MainLayoutProps {
  user: SupabaseUser;
  session: Session;
  onSignOut: () => void;
}

interface UserProfile {
  credits: number;
  role: string;
}

interface CreditFormData {
  amount_mmk: number;
  credits_requested: number;
  payment_method: PaymentMethod;
  payment_proof: File | null;
}

const PAYMENT_METHODS = {
  kpay: {
    name: "KPay",
    account: "09-123-456-789",
    instructions: "Send payment to KPay account: 09-123-456-789\nInclude your name in the payment description."
  },
  wavepay: {
    name: "Wave Pay", 
    account: "09-987-654-321",
    instructions: "Send payment to Wave Pay account: 09-987-654-321\nInclude your name in the payment description."
  }
} as const;

export default function MainLayout({ user, session, onSignOut }: MainLayoutProps) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'store' | 'credits' | 'orders' | 'admin'>('dashboard');
  const [creditForm, setCreditForm] = useState<CreditFormData>({
    amount_mmk: 1000,
    credits_requested: 10,
    payment_method: 'kpay' as PaymentMethod,
    payment_proof: null
  });
  const [isSubmittingCredit, setIsSubmittingCredit] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  // Admin check is now solely based on database role for security
  const isAdmin = userProfile?.role === 'admin';

  useEffect(() => {
    fetchUserProfile();
  }, [user.id]);

  const fetchUserProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('credits, role')
        .eq('id', user.id)
        .single();

      if (error) {
        // Only attempt to create profile if the user record doesn't exist (PGRST116 is "not found" error)
        if (error.code === 'PGRST116') {
          console.log('User profile not found, creating new profile...');
          
          // Create new profile using only the authenticated user's ID
          const { data: newProfile, error: insertError } = await supabase
            .from('users')
            .insert([
              {
                id: user.id,
                email: user.email!,
                name: user.user_metadata?.name || user.email!.split('@')[0],
                // Let database defaults handle credits and role assignment
              }
            ])
            .select('credits, role')
            .single();
          
          if (insertError) {
            console.error('Error creating user profile:', insertError);
            
            // If we get a duplicate key error, try to fetch the profile one more time
            if (insertError.code === '23505') { // Duplicate key error
              console.log('Duplicate key error detected, attempting final fetch...');
              const { data: finalProfile, error: finalError } = await supabase
                .from('users')
                .select('credits, role')
                .eq('id', user.id)
                .single();
              
              if (!finalError && finalProfile) {
                setUserProfile(finalProfile);
              } else {
                toast({
                  variant: "destructive",
                  title: "Profile creation failed",
                  description: "Unable to create your user profile. Please try refreshing the page.",
                });
              }
            } else {
              toast({
                variant: "destructive",
                title: "Profile creation failed", 
                description: "Unable to create your user profile. Please try refreshing the page.",
              });
            }
          } else if (newProfile) {
            setUserProfile(newProfile);
          }
        } else {
          // For other errors (permissions, network, etc.), log and show error
          console.error('Error fetching user profile:', error);
          toast({
            variant: "destructive",
            title: "Profile fetch failed",
            description: "Unable to load your profile. Please try refreshing the page.",
          });
        }
      } else {
        setUserProfile(data);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      toast({
        variant: "destructive",
        title: "Unexpected error",
        description: "An unexpected error occurred. Please try refreshing the page.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        variant: "destructive",
        title: "Error signing out",
        description: error.message,
      });
    } else {
      onSignOut();
    }
  };

  const mainMenuItems = [
    {
      icon: ShoppingBag,
      title: "Browse Products",
      description: "View our catalog of digital goods.",
      onClick: () => setCurrentView('store')
    },
    {
      icon: CreditCard,
      title: "Buy Credits",
      description: "Top up your account balance.",
      onClick: () => setCurrentView('credits')
    },
    {
      icon: FileText,
      title: "My Orders",
      description: "Check your order history and status.",
      onClick: () => setCurrentView('orders')
    },
    {
      icon: HelpCircle,
      title: "FAQ",
      description: "Find answers to common questions.",
      onClick: () => toast({ title: "FAQ feature coming soon!" })
    }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-2 border-brand-orange border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const renderDashboard = () => (
    <div className="min-h-screen bg-gradient-hero">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-8 w-8 text-brand-orange fill-current" />
              <h1 className="text-2xl font-bold text-foreground">Operators Store</h1>
            </div>

            <div className="flex items-center gap-4">
              {/* User Credits */}
              <div className="text-right hidden sm:block">
                <p className="text-sm text-muted-foreground">Your Credits:</p>
                <p className="text-xl font-bold text-brand-orange">
                  {userProfile?.credits?.toFixed(2) || '0.00'} C
                </p>
              </div>

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-brand-orange/20 flex items-center justify-center">
                      <User className="h-4 w-4 text-brand-orange" />
                    </div>
                    <span className="hidden sm:inline">
                      {user.user_metadata?.name || user.email?.split('@')[0]}
                    </span>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-card border-border">
                  <div className="px-2 py-2">
                    <p className="text-sm font-medium">Welcome!</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                    <div className="sm:hidden mt-2">
                      <Badge variant="secondary" className="bg-brand-orange/20 text-brand-orange">
                        {userProfile?.credits?.toFixed(2) || '0.00'} Credits
                      </Badge>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" />
                    My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Contact Admin
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="text-brand-orange"
                        onClick={() => setCurrentView('admin')}
                      >
                        <Shield className="mr-2 h-4 w-4" />
                        Admin Panel
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {user.user_metadata?.name || user.email?.split('@')[0]}!
          </h2>
          <p className="text-muted-foreground">
            Choose from our services below to get started.
          </p>
        </div>

        {/* Quick Stats - Mobile Visible */}
        <div className="sm:hidden mb-6">
          <Card className="bg-gradient-card border-border">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Your Balance</p>
                <p className="text-2xl font-bold text-brand-orange">
                  {userProfile?.credits?.toFixed(2) || '0.00'} C
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  ≈ {((userProfile?.credits || 0) * 100).toFixed(0)} MMK
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Menu Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mainMenuItems.map((item, index) => (
            <Card
              key={index}
              className="bg-gradient-card border-border hover:border-brand-orange/50 transition-all cursor-pointer group"
              onClick={item.onClick}
              data-testid={`card-menu-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-brand-orange/20 flex items-center justify-center group-hover:bg-brand-orange/30 transition-colors">
                    <item.icon className="h-6 w-6 text-brand-orange" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                    <CardDescription className="text-sm">
                      {item.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>

        {/* Admin Quick Access */}
        {isAdmin && (
          <div className="mt-8">
            <Card className="bg-gradient-primary border-brand-orange">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Shield className="h-5 w-5" />
                  Admin Quick Access
                </CardTitle>
                <CardDescription className="text-white/80">
                  Manage your telco credits platform
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button variant="secondary" size="sm" onClick={() => setCurrentView('admin')}>
                    Manage Users
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setCurrentView('admin')}>
                    View Orders
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setCurrentView('admin')}>
                    Credit Requests
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setCurrentView('admin')}>
                    Site Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );

  const handleCreditAmountChange = (value: string) => {
    const amount = parseInt(value) || 0;
    const credits = mmkToCredits(amount);
    setCreditForm(prev => ({
      ...prev,
      amount_mmk: amount,
      credits_requested: credits
    }));
    // Clear amount error when user types
    if (formErrors.amount_mmk) {
      setFormErrors(prev => ({ ...prev, amount_mmk: '' }));
    }
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setCreditForm(prev => ({ ...prev, payment_method: method }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setCreditForm(prev => ({ ...prev, payment_proof: file }));
    // Clear file error when user selects file
    if (formErrors.payment_proof) {
      setFormErrors(prev => ({ ...prev, payment_proof: '' }));
    }
  };

  const validateCreditForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Validate using Zod schema
    const validation = creditRequestSchema.safeParse({
      amount_mmk: creditForm.amount_mmk,
      credits_requested: creditForm.credits_requested,
      payment_method: creditForm.payment_method
    });

    if (!validation.success) {
      validation.error.errors.forEach(error => {
        errors[error.path[0] as string] = error.message;
      });
    }

    // Additional file validation
    if (!creditForm.payment_proof) {
      errors.payment_proof = 'Payment proof screenshot is required';
    } else if (!creditForm.payment_proof.type.startsWith('image/')) {
      errors.payment_proof = 'Please upload an image file';
    } else if (creditForm.payment_proof.size > 5 * 1024 * 1024) { // 5MB limit
      errors.payment_proof = 'File size must be less than 5MB';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const uploadPaymentProof = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}_${Date.now()}.${fileExt}`;
    const filePath = `payment-proofs/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('payment-proofs')
      .upload(filePath, file);

    if (uploadError) {
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('payment-proofs')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleCreditSubmit = async () => {
    if (!validateCreditForm()) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fix the errors in the form before submitting.",
      });
      return;
    }

    setIsSubmittingCredit(true);
    try {
      let paymentProofUrl = null;
      
      if (creditForm.payment_proof) {
        paymentProofUrl = await uploadPaymentProof(creditForm.payment_proof);
      }

      const { error } = await supabase
        .from('credit_requests')
        .insert({
          user_id: user.id,
          amount_mmk: creditForm.amount_mmk,
          credits_requested: creditForm.credits_requested,
          payment_method: creditForm.payment_method,
          payment_proof_url: paymentProofUrl,
          status: 'pending'
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Credit Request Submitted",
        description: `Your request for ${formatCredits(creditForm.credits_requested)} has been submitted for admin approval.`,
      });

      // Reset form
      setCreditForm({
        amount_mmk: 1000,
        credits_requested: 10,
        payment_method: 'kpay',
        payment_proof: null
      });
      setFormErrors({});
      
      // Reset file input
      const fileInput = document.getElementById('payment-proof') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

    } catch (error: any) {
      console.error('Credit request error:', error);
      toast({
        variant: "destructive",
        title: "Submission Failed",
        description: error.message || "Failed to submit credit request. Please try again.",
      });
    } finally {
      setIsSubmittingCredit(false);
    }
  };

  const renderCredits = () => (
    <div className="min-h-screen bg-gradient-hero">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentView('dashboard')}
                className="flex items-center gap-2"
                data-testid="button-back-dashboard"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-2">
                <CreditCard className="h-6 w-6 text-brand-orange" />
                <h1 className="text-xl font-bold text-foreground">Buy Credits</h1>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Current Balance:</p>
              <p className="text-lg font-bold text-brand-orange">
                {formatCredits(userProfile?.credits || 0)}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Credit Pricing Info */}
          <Card className="mb-6 bg-gradient-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-brand-orange" />
                Credit Pricing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {defaultCreditPackages.map((pkg, index) => (
                  <div 
                    key={index} 
                    className={`p-3 rounded-lg border text-center cursor-pointer transition-all ${
                      creditForm.amount_mmk === pkg.mmk 
                        ? 'border-brand-orange bg-brand-orange/10' 
                        : 'border-border hover:border-brand-orange/50'
                    }`}
                    onClick={() => handleCreditAmountChange(pkg.mmk.toString())}
                    data-testid={`package-${pkg.credits}-credits`}
                  >
                    <p className="font-semibold text-brand-orange">{pkg.label}</p>
                    <p className="text-sm text-muted-foreground">{formatMmk(pkg.mmk)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Credit Purchase Form */}
          <Card className="bg-gradient-card border-border">
            <CardHeader>
              <CardTitle>Purchase Credits</CardTitle>
              <CardDescription>
                Fill out the form below to request credits. An admin will approve your request after verifying payment.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Amount Input */}
              <div className="space-y-2">
                <Label htmlFor="amount_mmk">Amount (MMK) *</Label>
                <Input
                  id="amount_mmk"
                  type="number"
                  min="1000"
                  step="100"
                  value={creditForm.amount_mmk || ''}
                  onChange={(e) => handleCreditAmountChange(e.target.value)}
                  placeholder="Enter amount in MMK (minimum 1000)"
                  className={formErrors.amount_mmk ? 'border-red-500' : ''}
                  data-testid="input-amount-mmk"
                />
                <div className="flex justify-between text-sm">
                  <span className={formErrors.amount_mmk ? 'text-red-500' : 'text-muted-foreground'}>
                    {formErrors.amount_mmk || 'Minimum: 1,000 MMK'}
                  </span>
                  <span className="text-brand-orange font-medium">
                    = {formatCredits(creditForm.credits_requested)}
                  </span>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="space-y-4">
                <Label>Payment Method *</Label>
                <RadioGroup
                  value={creditForm.payment_method}
                  onValueChange={handlePaymentMethodChange}
                  className="space-y-3"
                >
                  {Object.entries(PAYMENT_METHODS).map(([key, method]) => (
                    <div key={key} className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem 
                          value={key} 
                          id={key} 
                          data-testid={`radio-payment-${key}`}
                        />
                        <Label htmlFor={key} className="font-medium">
                          {method.name}
                        </Label>
                      </div>
                      
                      {creditForm.payment_method === key && (
                        <Alert className="ml-6 bg-blue-50 border-blue-200">
                          <AlertCircle className="h-4 w-4 text-blue-600" />
                          <AlertDescription className="text-blue-800 whitespace-pre-line">
                            {method.instructions}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  ))}
                </RadioGroup>
              </div>

              {/* Payment Proof Upload */}
              <div className="space-y-2">
                <Label htmlFor="payment-proof">Payment Proof Screenshot *</Label>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <Input
                      id="payment-proof"
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className={formErrors.payment_proof ? 'border-red-500' : ''}
                      data-testid="input-payment-proof"
                    />
                  </div>
                  {creditForm.payment_proof && (
                    <div className="flex items-center gap-1 text-green-600">
                      <Check className="h-4 w-4" />
                      <span className="text-sm">{creditForm.payment_proof.name}</span>
                    </div>
                  )}
                </div>
                <p className={`text-sm ${
                  formErrors.payment_proof ? 'text-red-500' : 'text-muted-foreground'
                }`}>
                  {formErrors.payment_proof || 'Upload a screenshot of your payment confirmation (Max 5MB)'}
                </p>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <Button
                  onClick={handleCreditSubmit}
                  disabled={isSubmittingCredit}
                  className="w-full"
                  size="lg"
                  data-testid="button-submit-credit-request"
                >
                  {isSubmittingCredit ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Request {formatCredits(creditForm.credits_requested)} for {formatMmk(creditForm.amount_mmk)}
                    </>
                  )}
                </Button>
              </div>

              {/* Help Text */}
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  After submitting, an admin will review your payment proof and approve your credit request. 
                  You will receive the credits in your account once approved.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );

  const renderCurrentView = () => {
    switch (currentView) {
      case 'store':
        return (
          <Store 
            onBack={() => setCurrentView('dashboard')} 
            userCredits={userProfile?.credits || 0}
          />
        );
      case 'credits':
        return renderCredits();
      case 'orders':
        return (
          <div className="min-h-screen bg-gradient-hero p-4">
            <Card className="max-w-md mx-auto mt-8">
              <CardHeader>
                <CardTitle>My Orders</CardTitle>
                <CardDescription>Feature coming soon!</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setCurrentView('dashboard')}>Back to Dashboard</Button>
              </CardContent>
            </Card>
          </div>
        );
      case 'admin':
        return (
          <div className="min-h-screen bg-gradient-hero p-4">
            <Card className="max-w-md mx-auto mt-8">
              <CardHeader>
                <CardTitle>Admin Panel</CardTitle>
                <CardDescription>Feature coming soon!</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setCurrentView('dashboard')}>Back to Dashboard</Button>
              </CardContent>
            </Card>
          </div>
        );
      default:
        return renderDashboard();
    }
  };

  return renderCurrentView();
}