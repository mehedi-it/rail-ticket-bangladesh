import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';

export const WaitingRoomPage: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/search');
    }, 1500);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-12 text-center space-y-5">
      <div className="w-14 h-14 border-4 border-gray-200 border-t-[#006A4E] rounded-full animate-spin" />
      <h1 className="text-xl font-bold text-gray-900">{t('processing_msg')}</h1>
    </div>
  );
};
