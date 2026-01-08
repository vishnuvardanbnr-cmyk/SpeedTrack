import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getVirtualBalance, depositToVirtualWallet, withdrawFromVirtualWallet, calculateWithdrawal, getWalletTransactions, WalletTransaction } from "@/lib/web3/virtualWallet";
import { getTokenBalances } from "@/lib/web3/contracts";
import { useToast } from "@/hooks/use-toast";
import BottomNav from "@/components/speedtrack/layout/BottomNav";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function FundsPage() {
  const { account, isConnected } = useWeb3();
  const { toast } = useToast();
  
  const [virtualBalance, setVirtualBalance] = useState("0");
  const [externalBalance, setExternalBalance] = useState("0");
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawFee, setWithdrawFee] = useState("0");
  const [withdrawNet, setWithdrawNet] = useState("0");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const fetchBalances = async () => {
    if (!account || !isConnected) return;
    
    try {
      setIsLoading(true);
      const [vBalance, tokenBalances, txs] = await Promise.all([
        getVirtualBalance(account),
        getTokenBalances(account),
        getWalletTransactions(account)
      ]);
      
      setVirtualBalance(vBalance);
      setExternalBalance(tokenBalances.usdt);
      setTransactions(txs);
    } catch (error) {
      console.error("Error fetching balances:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected]);

  useEffect(() => {
    const calculateFees = async () => {
      if (withdrawAmount && parseFloat(withdrawAmount) > 0) {
        const result = await calculateWithdrawal(withdrawAmount);
        setWithdrawFee(result.fee);
        setWithdrawNet(result.netAmount);
      } else {
        setWithdrawFee("0");
        setWithdrawNet("0");
      }
    };
    calculateFees();
  }, [withdrawAmount]);

  const handleDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      toast({ title: "Invalid Amount", description: "Please enter a valid amount", variant: "destructive" });
      return;
    }

    if (parseFloat(depositAmount) > parseFloat(externalBalance)) {
      toast({ title: "Insufficient Balance", description: "You don't have enough USDT in your wallet", variant: "destructive" });
      return;
    }

    setIsProcessing(true);
    try {
      const result = await depositToVirtualWallet(depositAmount);
      if (result.success) {
        toast({ title: "Deposit Successful", description: `${depositAmount} USDT deposited to your virtual wallet` });
        setDepositModalOpen(false);
        setDepositAmount("");
        await fetchBalances();
      } else {
        toast({ title: "Deposit Failed", description: result.error || "Transaction failed", variant: "destructive" });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Deposit failed", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) < 1) {
      toast({ title: "Invalid Amount", description: "Minimum withdrawal is 1 USDT", variant: "destructive" });
      return;
    }

    if (parseFloat(withdrawAmount) > parseFloat(virtualBalance)) {
      toast({ title: "Insufficient Balance", description: "You don't have enough balance in your virtual wallet", variant: "destructive" });
      return;
    }

    setIsProcessing(true);
    try {
      const result = await withdrawFromVirtualWallet(withdrawAmount);
      if (result.success) {
        toast({ title: "Withdrawal Successful", description: `${withdrawNet} USDT sent to your wallet (10% service fee: ${withdrawFee} USDT)` });
        setWithdrawModalOpen(false);
        setWithdrawAmount("");
        await fetchBalances();
      } else {
        toast({ title: "Withdrawal Failed", description: result.error || "Transaction failed", variant: "destructive" });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Withdrawal failed", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionIcon = (type: WalletTransaction['type']) => {
    switch (type) {
      case 'deposit': return 'fa-arrow-down';
      case 'withdraw': return 'fa-arrow-up';
      case 'refund': return 'fa-undo';
      case 'level_income': return 'fa-sitemap';
      case 'roi_claim': return 'fa-chart-line';
      case 'bonus': return 'fa-gift';
      default: return 'fa-circle';
    }
  };

  const getTransactionColor = (type: WalletTransaction['type']) => {
    switch (type) {
      case 'deposit': return 'text-green-400';
      case 'withdraw': return 'text-red-400';
      case 'refund': return 'text-neon-blue';
      case 'level_income': return 'text-electric-purple';
      case 'roi_claim': return 'text-yellow-400';
      case 'bonus': return 'text-pink-400';
      default: return 'text-gray-400';
    }
  };

  const getTransactionLabel = (type: WalletTransaction['type']) => {
    switch (type) {
      case 'deposit': return 'Deposit';
      case 'withdraw': return 'Withdraw';
      case 'refund': return 'Capital Return';
      case 'level_income': return 'Level Income';
      case 'roi_claim': return 'ROI Claim';
      case 'bonus': return 'Bonus';
      default: return 'Transaction';
    }
  };

  return (
    <main className="min-h-screen pb-20">
      <header className="relative z-50 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            <button
              onClick={() => window.history.back()}
              className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0"
              data-testid="button-back"
            >
              <i className="fas fa-arrow-left text-neon-blue text-sm"></i>
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-orbitron font-bold text-neon-blue truncate">Virtual Wallet</h1>
              <p className="text-xs text-gray-400">Manage your funds</p>
            </div>
          </div>
          <button
            onClick={fetchBalances}
            className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center"
            data-testid="button-refresh"
          >
            <i className={`fas fa-sync-alt text-neon-blue text-sm ${isLoading ? 'animate-spin' : ''}`}></i>
          </button>
        </div>
      </header>

      <section className="px-4 mb-6">
        <div className="bg-gradient-to-br from-neon-blue/20 via-electric-purple/10 to-transparent rounded-3xl p-6 border border-neon-blue/30">
          <div className="text-center mb-4">
            <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Virtual Wallet Balance</p>
            <h2 className="text-4xl font-orbitron font-bold text-white" data-testid="text-virtual-balance">
              ${parseFloat(virtualBalance).toFixed(2)}
            </h2>
            <p className="text-sm text-gray-400 mt-1">USDT</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setDepositModalOpen(true)}
              className="py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-green-500 to-emerald-500 text-white flex items-center justify-center gap-2"
              data-testid="button-deposit"
            >
              <i className="fas fa-arrow-down"></i>
              Deposit
            </button>
            <button
              onClick={() => setWithdrawModalOpen(true)}
              className="py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-red-500 text-white flex items-center justify-center gap-2"
              data-testid="button-withdraw"
            >
              <i className="fas fa-arrow-up"></i>
              Withdraw
            </button>
          </div>
        </div>
      </section>

      <section className="px-4 mb-6">
        <div className="bg-gray-900/50 rounded-2xl p-4 border border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <i className="fas fa-wallet text-yellow-400"></i>
              </div>
              <div>
                <p className="text-xs text-gray-400">External Wallet</p>
                <p className="text-lg font-bold text-white" data-testid="text-external-balance">
                  ${parseFloat(externalBalance).toFixed(2)} USDT
                </p>
              </div>
            </div>
            <i className="fab fa-ethereum text-2xl text-gray-600"></i>
          </div>
        </div>
      </section>

      <section className="px-4 mb-6">
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-4 border border-blue-500/20">
          <div className="flex items-start gap-3">
            <i className="fas fa-info-circle text-neon-blue mt-0.5"></i>
            <div>
              <p className="text-sm font-medium text-white mb-1">How It Works</p>
              <ul className="text-xs text-gray-400 space-y-1">
                <li>Deposit USDT to invest in pools</li>
                <li>All earnings credited to virtual wallet</li>
                <li>10% service fee on withdrawals</li>
                <li>Min withdrawal: 1 USDT</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 mb-6">
        <h3 className="text-lg font-orbitron font-bold text-white mb-4">Recent Activity</h3>
        {(() => {
          const walletTxs = transactions.filter(tx => tx.type === 'deposit' || tx.type === 'withdraw');
          const totalPages = Math.ceil(walletTxs.length / ITEMS_PER_PAGE);
          const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
          const paginatedTxs = walletTxs.slice(startIdx, startIdx + ITEMS_PER_PAGE);
          
          return (
            <>
              <div className="space-y-3">
                {walletTxs.length === 0 ? (
                  <div className="bg-gray-900/50 rounded-xl p-6 text-center border border-gray-800">
                    <i className="fas fa-history text-3xl text-gray-600 mb-2"></i>
                    <p className="text-gray-400 text-sm">No deposits or withdrawals yet</p>
                  </div>
                ) : (
                  paginatedTxs.map((tx, index) => (
                    <div key={startIdx + index} className="bg-gray-900/50 rounded-xl p-4 border border-gray-800 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center ${getTransactionColor(tx.type)}`}>
                          <i className={`fas ${getTransactionIcon(tx.type)}`}></i>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{getTransactionLabel(tx.type)}</p>
                          <p className="text-xs text-gray-500">{formatDate(tx.timestamp)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${tx.type === 'withdraw' ? 'text-red-400' : 'text-green-400'}`}>
                          {tx.type === 'withdraw' ? '-' : '+'}${parseFloat(tx.amount).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="w-9 h-9 rounded-lg bg-gray-800 flex items-center justify-center text-gray-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700"
                    data-testid="button-prev-page"
                  >
                    <i className="fas fa-chevron-left text-sm"></i>
                  </button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-medium transition-colors ${
                            currentPage === pageNum 
                              ? 'bg-neon-blue text-dark-primary' 
                              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                          }`}
                          data-testid={`button-page-${pageNum}`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="w-9 h-9 rounded-lg bg-gray-800 flex items-center justify-center text-gray-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700"
                    data-testid="button-next-page"
                  >
                    <i className="fas fa-chevron-right text-sm"></i>
                  </button>
                </div>
              )}
              
              {walletTxs.length > 0 && (
                <p className="text-center text-xs text-gray-500 mt-3">
                  Showing {startIdx + 1}-{Math.min(startIdx + ITEMS_PER_PAGE, walletTxs.length)} of {walletTxs.length} transactions
                </p>
              )}
            </>
          );
        })()}
      </section>

      <Dialog open={depositModalOpen} onOpenChange={setDepositModalOpen}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-xl font-orbitron text-neon-blue flex items-center gap-2">
              <i className="fas fa-arrow-down text-green-400"></i>
              Deposit USDT
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Transfer USDT from your wallet to your virtual balance
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700">
              <p className="text-xs text-gray-400 mb-1">Available in External Wallet</p>
              <p className="text-lg font-bold text-white">${parseFloat(externalBalance).toFixed(2)} USDT</p>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">Amount to Deposit</label>
              <div className="relative">
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 pr-20 text-white text-lg focus:outline-none focus:border-neon-blue"
                  disabled={isProcessing}
                  data-testid="input-deposit-amount"
                />
                <button
                  onClick={() => setDepositAmount(externalBalance)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neon-blue bg-neon-blue/10 px-2 py-1 rounded"
                  data-testid="button-deposit-max"
                >
                  MAX
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              {[50, 100, 250, 500].filter(a => a <= parseFloat(externalBalance)).map(amount => (
                <button
                  key={amount}
                  onClick={() => setDepositAmount(amount.toString())}
                  className="flex-1 py-2 text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg"
                  data-testid={`button-deposit-quick-${amount}`}
                >
                  ${amount}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDepositModalOpen(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeposit} 
              disabled={isProcessing || !depositAmount || parseFloat(depositAmount) <= 0}
              className="bg-gradient-to-r from-green-500 to-emerald-500"
              data-testid="button-confirm-deposit"
            >
              {isProcessing ? <><i className="fas fa-spinner fa-spin mr-2"></i>Processing...</> : 'Confirm Deposit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={withdrawModalOpen} onOpenChange={setWithdrawModalOpen}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-xl font-orbitron text-neon-blue flex items-center gap-2">
              <i className="fas fa-arrow-up text-orange-400"></i>
              Withdraw USDT
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Withdraw USDT from your virtual balance (10% service fee)
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700">
              <p className="text-xs text-gray-400 mb-1">Virtual Wallet Balance</p>
              <p className="text-lg font-bold text-white">${parseFloat(virtualBalance).toFixed(2)} USDT</p>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">Amount to Withdraw</label>
              <div className="relative">
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 pr-20 text-white text-lg focus:outline-none focus:border-neon-blue"
                  disabled={isProcessing}
                  min="1"
                  data-testid="input-withdraw-amount"
                />
                <button
                  onClick={() => setWithdrawAmount(virtualBalance)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neon-blue bg-neon-blue/10 px-2 py-1 rounded"
                  data-testid="button-withdraw-max"
                >
                  MAX
                </button>
              </div>
            </div>

            {parseFloat(withdrawAmount) > 0 && (
              <div className="bg-orange-500/10 rounded-xl p-4 border border-orange-500/30 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Withdrawal Amount</span>
                  <span className="text-white font-medium">${parseFloat(withdrawAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Service Fee (10%)</span>
                  <span className="text-red-400 font-medium">-${parseFloat(withdrawFee).toFixed(2)}</span>
                </div>
                <div className="h-px bg-gray-700"></div>
                <div className="flex justify-between text-sm">
                  <span className="text-white font-medium">You Will Receive</span>
                  <span className="text-green-400 font-bold">${parseFloat(withdrawNet).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawModalOpen(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              onClick={handleWithdraw} 
              disabled={isProcessing || !withdrawAmount || parseFloat(withdrawAmount) < 1 || parseFloat(withdrawAmount) > parseFloat(virtualBalance)}
              className="bg-gradient-to-r from-orange-500 to-red-500"
              data-testid="button-confirm-withdraw"
            >
              {isProcessing ? <><i className="fas fa-spinner fa-spin mr-2"></i>Processing...</> : 'Confirm Withdraw'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </main>
  );
}
