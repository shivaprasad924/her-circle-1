import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  Heart,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { PRODUCT_CATALOG } from '../data/catalog.ts';
import type { CartItem, ProductItem, ShopCategory } from '../types.ts';

const CATEGORIES: Array<'All' | ShopCategory> = [
  'All',
  'Period Care',
  'Personal Hygiene',
  'Skincare',
  'Haircare',
  'Food and Cravings',
  'Wellness Products',
];

function ProductArtwork({ product }: { product: ProductItem }) {
  if (product.imageUrl) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        className="w-full h-44 object-cover"
      />
    );
  }

  const toneMap: Record<ProductItem['accentTone'], { bg: string; stroke: string; label: string }> = {
    pink: { bg: 'bg-[#F9ECF1]', stroke: '#9E4B73', label: 'Botanical Care' },
    lavender: { bg: 'bg-[#F1EEF8]', stroke: '#6E5699', label: 'Gentle Balance' },
    green: { bg: 'bg-[#EDF4EF]', stroke: '#4A6E57', label: 'Pure Earth' },
    plum: { bg: 'bg-[#F3EBF1]', stroke: '#4A1D42', label: 'Her Circle Edit' },
  };
  const tone = toneMap[product.accentTone];

  return (
    <div className={`w-full h-44 ${tone.bg} flex flex-col items-center justify-center p-4`}>
      <svg viewBox="0 0 80 80" className="w-16 h-16 mb-2" fill="none">
        <circle cx="40" cy="40" r="30" stroke={tone.stroke} strokeWidth="1.5" strokeDasharray="3 3" />
        <path
          d="M40 20C33 29 29 36 29 44C29 50.6 33.9 56 40 56C46.1 56 51 50.6 51 44C51 36 47 29 40 20Z"
          stroke={tone.stroke}
          strokeWidth="1.8"
          fill="white"
        />
      </svg>
      <span className="text-xs font-medium text-[#5E4B5C]">{product.category}</span>
    </div>
  );
}

export function ShopModule() {
  const { profile, orders, wishlist, placeShopOrder, toggleWishlist, updateProfile } = useAuth();

  const [category, setCategory] = useState<'All' | ShopCategory>('All');
  const [search, setSearch] = useState('');
  const [discreetOnly, setDiscreetOnly] = useState(false);
  const [viewTab, setViewTab] = useState<'browse' | 'wishlist' | 'orders'>('browse');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [discreetPackaging, setDiscreetPackaging] = useState(true);
  const [deliveryAddress, setDeliveryAddress] = useState(profile?.deliveryAddress || '');
  const [paymentMode, setPaymentMode] = useState<'demo_upi' | 'demo_card' | 'cod'>('demo_upi');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [orderNotice, setOrderNotice] = useState('');

  const isPremium = profile?.subscriptionPlan === 'premium';

  const filteredProducts = useMemo(() => {
    return PRODUCT_CATALOG.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (discreetOnly && !p.discreetEligible) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, discreetOnly, search]);

  const addToCart = (product: ProductItem, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { product, quantity: qty }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const rawSubtotal = cart.reduce((acc, i) => acc + i.product.price * i.quantity, 0);
  const premiumSavings = isPremium
    ? cart.reduce(
        (acc, i) =>
          acc + (i.product.premiumDiscountEligible ? Math.round(i.product.price * i.quantity * 0.1) : 0),
        0
      )
    : 0;
  const deliveryFee = cart.length === 0 ? 0 : isPremium || rawSubtotal >= 499 ? 0 : 49;
  const grandTotal = Math.max(0, rawSubtotal - premiumSavings + deliveryFee);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (deliveryAddress.trim().length < 5) {
      setOrderNotice('Please enter a complete delivery address before placing the demo order.');
      return;
    }

    setCheckoutBusy(true);
    setOrderNotice('');
    try {
      const summary = cart.map((c) => `${c.product.name} x${c.quantity}`).join(', ');
      const orderNumber = `HC-${Math.floor(1000 + Math.random() * 9000)}`;
      await updateProfile({ deliveryAddress: deliveryAddress.trim() });
      await placeShopOrder({
        orderNumber,
        itemCount: cartCount,
        itemsSummary: summary,
        totalAmount: grandTotal,
        discreetPackaging,
        deliveryAddress: deliveryAddress.trim(),
        paymentMode,
        orderStatus: discreetPackaging ? 'Packed Discreetly' : 'Confirmed',
      });
      setCart([]);
      setCartOpen(false);
      setViewTab('orders');
      setOrderNotice(
        `Demo order ${orderNumber} placed successfully! Check Order Tracking below.`
      );
    } finally {
      setCheckoutBusy(false);
    }
  };

  const isWishlisted = (id: string) => wishlist.some((w) => w.productId === id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5E7C68] mb-1">All-In-One Wellness Shop</p>
          <h1 className="font-display text-3xl font-semibold text-[#2A1829]">
            HER CIRCLE Essentials
          </h1>
          <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
            Period care, hygiene, skincare, haircare, cravings, and daily wellness—delivered in
            plain, unbranded discreet packaging when selected.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#F5EDF2] rounded-xl">
            <button
              type="button"
              onClick={() => setViewTab('browse')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                viewTab === 'browse' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
              }`}
            >
              Browse
            </button>
            <button
              type="button"
              onClick={() => setViewTab('wishlist')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums ${
                viewTab === 'wishlist' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
              }`}
            >
              Wishlist ({wishlist.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('orders')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums ${
                viewTab === 'orders' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
              }`}
            >
              Orders ({orders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#4A1D42] text-white text-xs font-medium inline-flex items-center gap-2 hover:bg-[#381432] tabular-nums"
          >
            <ShoppingBag className="w-4 h-4" />
            Bag ({cartCount})
          </button>
        </div>
      </div>

      {orderNotice && (
        <div className="p-4 rounded-2xl bg-[#EBF2ED] border border-[#C6DBC9] text-sm text-[#2B5937] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{orderNotice}</span>
        </div>
      )}

      {/* Premium Member Benefit Banner */}
      <div className="bg-[#FAF5FC] border border-[#E4D8EE] rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#4A1D42]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {isPremium
              ? 'Premium Member Benefit Active: 10% savings on eligible essentials and complimentary priority delivery.'
              : 'Free delivery on orders ₹499+ · Premium members enjoy 10% savings & complimentary delivery on every order.'}
          </span>
        </div>
        <span className="text-[#5E4B5C]">Demo Checkout Mode (No real charge)</span>
      </div>

      {viewTab === 'browse' && (
        <>
          {/* Search & Filters */}
          <div className="bg-white border border-[#EADCE4] rounded-2xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#7D687A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search pads, chocolate, cleanser, shampoo, tea..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                />
              </div>
              <button
                type="button"
                onClick={() => setDiscreetOnly((v) => !v)}
                className={`px-4 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors ${
                  discreetOnly
                    ? 'bg-[#4A1D42] text-white border-[#4A1D42]'
                    : 'bg-[#FAF7F9] text-[#2A1829] border-[#DFCED8]'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                Discreet Packaging Eligible
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    category === cat
                      ? 'bg-[#4A1D42] text-white'
                      : 'bg-[#F8F3F6] text-[#5E4B5C] hover:bg-[#EFE4EB]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#EADCE4] rounded-2xl p-10 text-center text-sm text-[#7D687A]">
              No products matched your search or filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const wishlisted = isWishlisted(product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white border border-[#EADCE4] rounded-2xl overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 transition-transform"
                  >
                    <div>
                      <div className="relative cursor-pointer" onClick={() => setSelectedProduct(product)}>
                        <ProductArtwork product={product} />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist({
                              productId: product.id,
                              productName: product.name,
                              category: product.category,
                              price: product.price,
                            });
                          }}
                          aria-label="Toggle wishlist"
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 border border-[#EADCE4] flex items-center justify-center text-[#4A1D42] hover:bg-white"
                        >
                          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#4A1D42]' : ''}`} />
                        </button>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center gap-2 text-xs text-[#7D687A] mb-1">
                          <span>{product.category}</span>
                          {product.discreetEligible && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#5E7C68]">Discreet pack</span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="text-left font-semibold text-base text-[#2A1829] hover:text-[#4A1D42] leading-snug"
                        >
                          {product.name}
                        </button>
                        <p className="text-xs text-[#5E4B5C] mt-1.5 line-clamp-2">
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-[#F6EFF3]">
                      <div>
                        <span className="text-base font-semibold text-[#4A1D42] tabular-nums">
                          ₹{product.price}
                        </span>
                        <span className="text-xs text-[#7D687A] block">{product.unit}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(product, 1)}
                        className="px-3.5 py-2 rounded-xl bg-[#4A1D42] text-white text-xs font-medium hover:bg-[#381432] transition-colors"
                      >
                        Add to Bag
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {viewTab === 'wishlist' && (
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6">
          <h2 className="font-display text-xl font-semibold text-[#2A1829] mb-4">Saved Wishlist</h2>
          {wishlist.length === 0 ? (
            <p className="text-sm text-[#7D687A] py-8 text-center">
              Your wishlist is empty. Tap the heart icon on any product to save it for later.
            </p>
          ) : (
            <div className="divide-y divide-[#F3EAF0]">
              {wishlist.map((w) => {
                const full = PRODUCT_CATALOG.find((p) => p.id === w.productId);
                return (
                  <div key={w.id} className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#5E4B5C]">{w.category}</p>
                      <p className="text-sm font-semibold text-[#2A1829]">{w.productName}</p>
                      <p className="text-sm font-medium text-[#4A1D42] tabular-nums">₹{w.price}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {full && (
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(full, 1);
                            setCartOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#4A1D42] text-white text-xs font-medium"
                        >
                          Move to Bag
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleWishlist(w)}
                        className="p-2 rounded-lg text-[#7D687A] hover:text-[#8C2B2B]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {viewTab === 'orders' && (
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#2A1829]">
              Order History & Tracking
            </h2>
            <span className="text-xs text-[#5E4B5C]">Demo Fulfillment Tracker</span>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-[#7D687A] py-8 text-center">
              You have not placed any orders yet.
            </p>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => {
                const steps = ['Confirmed', 'Packed Discreetly', 'Out for Delivery', 'Delivered'];
                const activeIdx = Math.max(0, steps.indexOf(ord.orderStatus));
                return (
                  <div
                    key={ord.id}
                    className="p-5 rounded-2xl border border-[#EADCE4] bg-[#FDFBFC] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1829] tabular-nums">
                        <Package className="w-4 h-4 text-[#4A1D42]" />
                        <span>Order {ord.orderNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>₹{ord.totalAmount}</span>
                      </div>
                      <span className="text-xs font-medium text-[#5E7C68]">
                        {ord.orderStatus} {ord.discreetPackaging ? '· Plain Discreet Box' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[#5E4B5C]">{ord.itemsSummary}</p>
                    <p className="text-xs text-[#7D687A]">Deliver to: {ord.deliveryAddress}</p>
                    <div className="grid grid-cols-4 gap-2 pt-2">
                      {steps.map((step, i) => (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              i <= activeIdx ? 'bg-[#5E7C68]' : 'bg-[#EADCE4]'
                            }`}
                          />
                          <p className="text-[11px] text-[#5E4B5C] truncate">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden border border-[#EADCE4]">
            <div className="relative">
              <ProductArtwork product={selectedProduct} />
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#2A1829]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs text-[#5E7C68] font-medium">{selectedProduct.category}</p>
                <h3 className="font-display text-xl font-semibold text-[#2A1829] mt-1">
                  {selectedProduct.name}
                </h3>
                <p className="text-lg font-semibold text-[#4A1D42] tabular-nums mt-1">
                  ₹{selectedProduct.price}{' '}
                  <span className="text-xs font-normal text-[#7D687A]">
                    · {selectedProduct.unit}
                  </span>
                </p>
              </div>
              <p className="text-sm text-[#5E4B5C] leading-relaxed">
                {selectedProduct.description}
              </p>
              <ul className="text-xs text-[#2A1829] space-y-1.5">
                {selectedProduct.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5E7C68]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              {selectedProduct.discreetEligible && (
                <p className="text-xs text-[#5E4B5C] bg-[#FAF5FC] p-3 rounded-xl border border-[#E4D8EE]">
                  Discreet Packaging Privacy: Ships in an unbranded kraft outer parcel with no
                  product names printed on the exterior shipping label.
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  addToCart(selectedProduct, 1);
                  setSelectedProduct(null);
                  setCartOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432]"
              >
                Add to Shopping Bag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Cart & Demo Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#EADCE4]">
                <h3 className="font-display text-xl font-semibold text-[#2A1829]">
                  Your Shopping Bag
                </h3>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="p-1.5 rounded-lg text-[#5E4B5C] hover:bg-[#FAF7F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="text-sm text-[#7D687A] py-10 text-center">
                  Your shopping bag is currently empty.
                </p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="p-3.5 rounded-xl border border-[#EADCE4] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#2A1829] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-[#4A1D42] tabular-nums">
                          ₹{item.product.price * item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, -1)}
                          className="w-7 h-7 rounded-lg border border-[#DFCED8] flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-semibold tabular-nums w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, 1)}
                          className="w-7 h-7 rounded-lg border border-[#DFCED8] flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <form onSubmit={handleCheckout} className="pt-5 border-t border-[#EADCE4] space-y-4">
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF5FC] border border-[#E4D8EE] cursor-pointer text-xs text-[#2A1829]">
                  <input
                    type="checkbox"
                    checked={discreetPackaging}
                    onChange={(e) => setDiscreetPackaging(e.target.checked)}
                    className="mt-0.5 accent-[#4A1D42]"
                  />
                  <span>
                    <strong>Discreet Plain Packaging</strong> — Unbranded outer box with private
                    billing descriptor.
                  </span>
                </label>

                <div>
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                    Delivery Address
                  </label>
                  <textarea
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    required
                    placeholder="House/Flat, Street, City, PIN Code"
                    className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-xs resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                    Demo Payment Method
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) =>
                      setPaymentMode(e.target.value as 'demo_upi' | 'demo_card' | 'cod')
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-xs bg-white"
                  >
                    <option value="demo_upi">UPI Payment (Demo Checkout)</option>
                    <option value="demo_card">Debit / Credit Card (Demo Checkout)</option>
                    <option value="cod">Cash on Delivery (Demo)</option>
                  </select>
                </div>

                <div className="space-y-1 text-xs text-[#5E4B5C] tabular-nums">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{rawSubtotal}</span>
                  </div>
                  {premiumSavings > 0 && (
                    <div className="flex justify-between text-[#5E7C68]">
                      <span>Premium Member Savings (10%)</span>
                      <span>-₹{premiumSavings}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery</span>
                    <span>{deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#2A1829] pt-1 border-t border-[#F0E5EC]">
                    <span>Total (Demo)</span>
                    <span>₹{grandTotal}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={checkoutBusy}
                  className="w-full py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50"
                >
                  {checkoutBusy ? 'Placing Demo Order...' : 'Complete Demo Checkout'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
