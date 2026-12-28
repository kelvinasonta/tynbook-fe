import { ServiceUnavailablePage } from '@shared/components/HttpErrorPage';
import { useSiteBrand } from '@shared/utils/brand';

interface MaintenanceScreenProps {
  message?: string;
  checking?: boolean;
  onRetry: () => void;
}

export function MaintenanceScreen({
  message,
  checking = false,
  onRetry,
}: MaintenanceScreenProps) {
  const brand = useSiteBrand();

  return (
    <ServiceUnavailablePage
      title="We'll be right back"
      message={
        message?.trim() ||
        `${brand.site_name} is undergoing scheduled maintenance. Please try again shortly.`
      }
      onRetry={onRetry}
      retrying={checking}
    />
  );
}
