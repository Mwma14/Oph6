import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Search, Star, ShoppingCart, ArrowLeft, Plus, Minus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Operator, Category, Product } from "@/lib/schemas";

interface StoreProps {
  onBack: () => void;
  userCredits: number;
}

function Store({ onBack, userCredits }: StoreProps) {
  const [selectedOperator, setSelectedOperator] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<Array<Product & { quantity: number }>>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();

  // Fetch operators
  const { data: operators, isLoading: operatorsLoading } = useQuery({
    queryKey: ['/api/operators'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('operators')
        .select('*')
        .eq('is_active', true)
        .order('name');
      
      if (error) throw error;
      return data as Operator[];
    }
  });

  // Fetch categories
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order');
      
      if (error) throw error;
      return data as Category[];
    }
  });

  // Fetch products based on filters
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['/api/products', selectedOperator, selectedCategory, searchQuery],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select(`
          *,
          operators (name, logo_url),
          categories (name)
        `)
        .eq('is_active', true);

      if (selectedOperator) {
        query = query.eq('operator_id', selectedOperator);
      }
      
      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory);
      }

      if (searchQuery) {
        query = query.ilike('name', `%${searchQuery}%`);
      }

      query = query.order('sort_order');

      const { data, error } = await query;
      if (error) throw error;
      return data as (Product & { operators: { name: string; logo_url?: string }; categories: { name: string } })[];
    },
    enabled: !!(selectedOperator || selectedCategory || searchQuery || (!selectedOperator && !selectedCategory))
  });

  const addToCart = (product: Product) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        return prevCart.map(item => 
          item.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
    
    toast({
      title: "Added to cart!",
      description: `${product.name} has been added to your cart.`,
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    
    setCart(prevCart => 
      prevCart.map(item => 
        item.id === productId 
          ? { ...item, quantity }
          : item
      )
    );
  };

  const cartTotal = cart.reduce((total, item) => total + (item.price_credits * item.quantity), 0);
  const cartTotalMMK = cart.reduce((total, item) => total + (item.price_mmk * item.quantity), 0);
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const getOperatorColor = (operatorName: string) => {
    const colors: Record<string, string> = {
      'Atom': 'bg-red-500',
      'MPT': 'bg-yellow-500', 
      'Mytel': 'bg-green-500',
      'Ooredoo': 'bg-blue-500'
    };
    return colors[operatorName] || 'bg-gray-500';
  };

  if (operatorsLoading || categoriesLoading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-2 border-brand-orange border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading store...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-hero">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onBack}
                data-testid="button-back"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Star className="h-6 w-6 text-brand-orange fill-current" />
                <h1 className="text-xl font-bold text-foreground">Operators Store</h1>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm text-muted-foreground">Your Credits:</p>
                <p className="text-lg font-bold text-brand-orange">
                  {userCredits.toFixed(2)} C
                </p>
              </div>
              
              {/* Cart Button */}
              <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
                <SheetTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="relative"
                    data-testid="button-cart"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {cartItemCount > 0 && (
                      <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 bg-brand-orange text-white rounded-full text-xs">
                        {cartItemCount}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[400px] sm:w-[540px]">
                  <SheetHeader>
                    <SheetTitle>Shopping Cart</SheetTitle>
                    <SheetDescription>
                      {cartItemCount === 0 ? "Your cart is empty" : `${cartItemCount} item${cartItemCount > 1 ? 's' : ''} in your cart`}
                    </SheetDescription>
                  </SheetHeader>
                  
                  <div className="mt-6 flex flex-col h-full">
                    {cart.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center">
                        <ShoppingCart className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
                        <p className="text-muted-foreground mb-4">Add some products to get started!</p>
                        <Button onClick={() => setIsCartOpen(false)} variant="buy">
                          Continue Shopping
                        </Button>
                      </div>
                    ) : (
                      <>
                        {/* Cart Items */}
                        <div className="flex-1 overflow-y-auto pr-2">
                          <div className="space-y-4">
                            {cart.map((item) => (
                              <Card key={item.id} className="p-4" data-testid={`cart-item-${item.id}`}>
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <h4 className="font-medium text-sm line-clamp-2" data-testid={`cart-item-name-${item.id}`}>
                                      {item.name}
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {item.price_credits.toFixed(2)} C each
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeFromCart(item.id)}
                                    className="text-destructive hover:text-destructive"
                                    data-testid={`button-remove-${item.id}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                
                                <div className="flex items-center justify-between mt-3">
                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                      disabled={item.quantity <= 1}
                                      className="h-8 w-8 p-0"
                                      data-testid={`button-decrease-${item.id}`}
                                    >
                                      <Minus className="h-3 w-3" />
                                    </Button>
                                    <span className="text-sm font-medium min-w-[2rem] text-center" data-testid={`quantity-${item.id}`}>
                                      {item.quantity}
                                    </span>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                      className="h-8 w-8 p-0"
                                      data-testid={`button-increase-${item.id}`}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-sm font-bold text-brand-orange" data-testid={`subtotal-${item.id}`}>
                                      {(item.price_credits * item.quantity).toFixed(2)} C
                                    </p>
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>
                        
                        {/* Cart Summary */}
                        <div className="border-t pt-4 mt-4">
                          <div className="space-y-2 mb-4">
                            <div className="flex justify-between text-sm">
                              <span>Subtotal ({cartItemCount} item{cartItemCount > 1 ? 's' : ''})</span>
                              <span data-testid="cart-subtotal">{cartTotal.toFixed(2)} C</span>
                            </div>
                            <div className="flex justify-between text-lg font-bold text-brand-orange">
                              <span>Total</span>
                              <span data-testid="cart-total">{cartTotal.toFixed(2)} C</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              ≈ {cartTotalMMK.toLocaleString()} MMK
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <Button 
                              variant="buy" 
                              className="w-full" 
                              disabled={userCredits < cartTotal}
                              data-testid="button-proceed-checkout"
                              onClick={() => {
                                toast({
                                  title: "Checkout initiated!",
                                  description: `Processing ${cartItemCount} item(s) for ${cartTotal.toFixed(2)} C`,
                                });
                                setCart([]);
                                setIsCartOpen(false);
                              }}
                            >
                              Proceed to Checkout - {cartTotal.toFixed(2)} C
                            </Button>
                            
                            {userCredits < cartTotal && (
                              <p className="text-xs text-destructive text-center">
                                Insufficient credits. You need {(cartTotal - userCredits).toFixed(2)} C more.
                              </p>
                            )}
                            
                            <Button 
                              variant="outline" 
                              className="w-full" 
                              onClick={() => setIsCartOpen(false)}
                              data-testid="button-continue-shopping"
                            >
                              Continue Shopping
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search"
            />
          </div>

          {/* Operators Grid */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Select Operator</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Button
                variant={selectedOperator === null ? "buy" : "outline"}
                onClick={() => setSelectedOperator(null)}
                className="h-16 flex flex-col items-center justify-center"
                data-testid="button-operator-all"
              >
                <Star className="h-6 w-6 mb-1" />
                <span className="text-xs">All</span>
              </Button>
              {operators?.map((operator) => (
                <Button
                  key={operator.id}
                  variant={selectedOperator === operator.id ? "buy" : "outline"}
                  onClick={() => setSelectedOperator(operator.id)}
                  className="h-16 flex flex-col items-center justify-center"
                  data-testid={`button-operator-${operator.name.toLowerCase()}`}
                >
                  <div className={`h-6 w-6 rounded mb-1 ${getOperatorColor(operator.name)}`} />
                  <span className="text-xs">{operator.name}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Categories</h3>
            <Tabs value={selectedCategory || "all"} onValueChange={(value) => setSelectedCategory(value === "all" ? null : value)}>
              <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                <TabsTrigger value="all" data-testid="tab-category-all">All</TabsTrigger>
                {categories?.map((category) => (
                  <TabsTrigger 
                    key={category.id} 
                    value={category.id}
                    data-testid={`tab-category-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {category.name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Products Grid */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">
              {selectedOperator || selectedCategory || searchQuery 
                ? "Filtered Products" 
                : "All Products"
              }
            </h3>
            <p className="text-sm text-muted-foreground">
              {products?.length || 0} products found
            </p>
          </div>

          {productsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-3 bg-muted rounded w-full mb-2"></div>
                    <div className="h-8 bg-muted rounded w-20"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product) => (
                <Card key={product.id} className="bg-gradient-card border-border hover:border-brand-orange/50 transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-base line-clamp-2" data-testid={`text-product-name-${product.id}`}>
                          {product.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <div className={`h-3 w-3 rounded ${getOperatorColor(product.operators.name)}`} />
                          <span className="text-xs text-muted-foreground">
                            {product.operators.name} • {product.categories.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {product.description && (
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {product.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-lg font-bold text-brand-orange" data-testid={`text-price-credits-${product.id}`}>
                          {product.price_credits.toFixed(2)} C
                        </p>
                        <p className="text-xs text-muted-foreground" data-testid={`text-price-mmk-${product.id}`}>
                          ≈ {product.price_mmk.toLocaleString()} MMK
                        </p>
                      </div>
                      <Button
                        variant="buy"
                        size="sm"
                        onClick={() => addToCart(product)}
                        disabled={userCredits < product.price_credits}
                        data-testid={`button-add-to-cart-${product.id}`}
                      >
                        Add to Cart
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-gradient-card border-border">
              <CardContent className="text-center py-12">
                <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No products found</h3>
                <p className="text-muted-foreground">
                  {searchQuery 
                    ? "Try adjusting your search terms or filters"
                    : "No products available at the moment"
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Cart Summary */}
        {cart.length > 0 && (
          <div className="fixed bottom-4 right-4 z-50">
            <Card className="bg-card border-brand-orange shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Cart Total:</p>
                    <p className="text-lg font-bold text-brand-orange">
                      {cartTotal.toFixed(2)} C
                    </p>
                  </div>
                  <Button 
                    variant="buy" 
                    data-testid="button-checkout"
                    onClick={() => setIsCartOpen(true)}
                  >
                    Checkout ({cartItemCount})
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

export default Store;