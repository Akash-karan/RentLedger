import { CurrencySymbol } from '../types';

// Base currency is INR (₹)
const FALLBACK_RATES: Record<CurrencySymbol, number> = {
  '₹': 1.0,
  '$': 0.01166, // 1 INR = ~0.01166 USD (1 USD ≈ 85.7 INR)
  '€': 0.01075, // 1 INR = ~0.01075 EUR (1 EUR ≈ 93.0 INR)
  '£': 0.00909, // 1 INR = ~0.00909 GBP (1 GBP ≈ 110.0 INR)
};

class CurrencyService {
  private rates: Record<CurrencySymbol, number> = { ...FALLBACK_RATES };
  private isLoadedFromApi = false;

  constructor() {
    // Attempt to fetch live exchange rates on instantiation
    this.fetchLiveRates();
  }

  /**
   * Fetch live exchange rates from open exchange rates API
   */
  public async fetchLiveRates(): Promise<boolean> {
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/INR');
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      
      if (data && data.rates) {
        this.rates = {
          '₹': 1.0,
          '$': data.rates.USD || FALLBACK_RATES['$'],
          '€': data.rates.EUR || FALLBACK_RATES['€'],
          '£': data.rates.GBP || FALLBACK_RATES['£'],
        };
        this.isLoadedFromApi = true;
        return true;
      }
    } catch (error) {
      console.warn('RentLedger: Failed to fetch live exchange rates, using fallback offline rates.', error);
    }
    return false;
  }

  /**
   * Convert an amount in INR to target currency
   */
  public convertAmount(amountInBase: number, targetCurrency: CurrencySymbol): number {
    const rate = this.rates[targetCurrency] || FALLBACK_RATES[targetCurrency] || 1.0;
    return amountInBase * rate;
  }

  /**
   * Format monetary amount in target currency with proper decimals & symbol
   * Example:
   *   formatCurrency(3500, '₹') -> "₹3,500"
   *   formatCurrency(3500, '$') -> "$40.81"
   */
  public formatCurrency(amountInBase: number, targetCurrency: CurrencySymbol): string {
    const converted = this.convertAmount(amountInBase, targetCurrency);
    
    if (targetCurrency === '₹') {
      const rounded = Math.round(converted);
      return `₹${rounded.toLocaleString()}`;
    }

    const formatted = converted.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return `${targetCurrency}${formatted}`;
  }

  public getRate(currency: CurrencySymbol): number {
    return this.rates[currency] || FALLBACK_RATES[currency] || 1.0;
  }

  public isUsingLiveRates(): boolean {
    return this.isLoadedFromApi;
  }
}

export const currencyService = new CurrencyService();
