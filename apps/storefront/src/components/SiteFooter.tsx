import Image from 'next/image';
import Link from 'next/link';
import { BRAND_NAME, formatInr, type CheckoutMode, type StoreSettingsRow } from '@alcamist/shared';

export function SiteFooter({
  settings,
  checkoutMode = 'prebooking',
}: {
  settings: StoreSettingsRow;
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const hasSellerName = settings.seller_legal_name.trim().length > 0;
  const hasSellerAddress = settings.seller_address.trim().length > 0;

  return (
    <footer className="border-t-4 border-[#B6F000] bg-[#0B0B0F] pb-[env(safe-area-inset-bottom)] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 sm:py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Image
            src="/images/alumist-logo-white.png"
            alt={BRAND_NAME}
            width={900}
            height={267}
            className="h-10 w-auto sm:h-11"
          />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/75">
            Potassium alum (phitkari) personal care for everyday routines. Free delivery above{' '}
            {formatInr(settings.free_shipping_threshold_paise)}, otherwise{' '}
            {formatInr(settings.flat_shipping_fee_paise)}.
          </p>
          <p className="mt-5 text-xs leading-relaxed text-white/60">
            {hasSellerName && (
              <>
                <strong className="text-white/85">Seller:</strong> {settings.seller_legal_name}
                <br />
              </>
            )}
            {hasSellerAddress && (
              <>
                <strong className="text-white/85">Address:</strong> {settings.seller_address}
                <br />
              </>
            )}
            {settings.support_email && (
              <>
                <strong className="text-white/85">Email:</strong>{' '}
                <a
                  href={`mailto:${settings.support_email}`}
                  className="underline decoration-white/30 underline-offset-2 hover:text-[#B6F000]"
                >
                  {settings.support_email}
                </a>
                <br />
              </>
            )}
            <strong className="text-white/85">Country of Origin:</strong>{' '}
            {settings.country_of_origin_default}
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#B6F000]">
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-white/85">
            <li>
              <Link href="/#shop" className="hover:text-[#B6F000]">
                Shop All
              </Link>
            </li>
            <li>
              <Link href="/routine" className="hover:text-[#B6F000]">
                Day 1–21 Routine
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#B6F000]">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/guides" className="hover:text-[#B6F000]">
                Care Guides
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-[#B6F000]">
                FAQs
              </Link>
            </li>
            <li>
              <Link href="/track-order" className="hover:text-[#B6F000]">
                Track Order
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#B6F000]">
                Contact &amp; Grievance
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#B6F000]">
            Policies
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-white/85">
            <li>
              <Link href="/policies/privacy" className="hover:text-[#B6F000]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/policies/terms" className="hover:text-[#B6F000]">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/policies/refunds" className="hover:text-[#B6F000]">
                Refund &amp; Return Policy
              </Link>
            </li>
            <li>
              <Link href="/policies/shipping" className="hover:text-[#B6F000]">
                Shipping Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/60">
        © {new Date().getUTCFullYear()} {BRAND_NAME}.{' '}
        {isPrebooking
          ? "Pre-booking mode: no payment is taken now. We'll contact you to confirm."
          : 'Prepaid orders via secure online payment.'}
      </div>
    </footer>
  );
}
