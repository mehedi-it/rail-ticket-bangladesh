import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '@rail-bd/core-rules';

const API_BASE = getApiBaseUrl(import.meta.env.VITE_API_URL);

export interface MediaAsset {
  id: string;
  filename: string;
  r2Key: string;
  publicUrl: string;
  mimeType: string;
  fileSizeBytes: number;
  width?: number;
  height?: number;
  sha256Hash: string;
  altTextEn: string;
  altTextBn: string;
  category: string;
  createdAt: string;
}

interface MediaLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
  categoryFilter?: string;
  title?: string;
}

export const MediaLibraryModal: React.FC<MediaLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  categoryFilter = 'ALL',
  title = 'Select Media Asset',
}) => {
  const [activeTab, setActiveTab] = useState<'LIBRARY' | 'UPLOAD'>('LIBRARY');
  const [mediaList, setMediaList] = useState<MediaAsset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(categoryFilter);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/media?category=${category}&search=${encodeURIComponent(search)}`);
      const data = await res.json();
      setMediaList(data.media || []);
    } catch {
      // Fallback local mock media
      setMediaList([
        {
          id: 'media_0001',
          filename: 'bd-railway-logo.svg',
          r2Key: 'media/branding/bd-railway-logo.svg',
          publicUrl: '/media/branding/bd-railway-logo.svg',
          mimeType: 'image/svg+xml',
          fileSizeBytes: 2048,
          width: 120,
          height: 120,
          sha256Hash: 'hash_001',
          altTextEn: 'Official Bangladesh Railway Emblem',
          altTextBn: 'বাংলাদেশ রেলওয়ের সরকারি প্রতীক',
          category: 'LOGO',
          createdAt: '2026-11-30',
        },
        {
          id: 'media_0002',
          filename: 'hero-suborno-banner.svg',
          r2Key: 'media/trains/hero-suborno-banner.svg',
          publicUrl: '/media/trains/hero-suborno-banner.svg',
          mimeType: 'image/svg+xml',
          fileSizeBytes: 4096,
          width: 1200,
          height: 600,
          sha256Hash: 'hash_002',
          altTextEn: 'Suborno Express Banner',
          altTextBn: 'সুবর্ণ এক্সপ্রেস',
          category: 'HERO_BANNER',
          createdAt: '2026-11-30',
        },
        {
          id: 'media_0003',
          filename: 'sonar-bangla-express.svg',
          r2Key: 'media/trains/sonar-bangla-express.svg',
          publicUrl: '/media/trains/sonar-bangla-express.svg',
          mimeType: 'image/svg+xml',
          fileSizeBytes: 3500,
          width: 800,
          height: 450,
          sha256Hash: 'hash_003',
          altTextEn: 'Sonar Bangla Express',
          altTextBn: 'সোনার বাংলা এক্সপ্রেস',
          category: 'TRAIN_PHOTO',
          createdAt: '2026-11-30',
        },
        {
          id: 'media_0004',
          filename: 'padma-bridge-rail.svg',
          r2Key: 'media/trains/padma-bridge-rail.svg',
          publicUrl: '/media/trains/padma-bridge-rail.svg',
          mimeType: 'image/svg+xml',
          fileSizeBytes: 3800,
          width: 800,
          height: 450,
          sha256Hash: 'hash_004',
          altTextEn: 'Padma Bridge Rail Link',
          altTextBn: 'পদ্মা সেতু রেল সংযোগ',
          category: 'TRAIN_PHOTO',
          createdAt: '2026-11-30',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMedia();
    }
  }, [isOpen, category, search]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadFeedback(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const content = (reader.result as string) || '';
      try {
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
        const res = await fetch(`${API_BASE}/media/upload`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            filename: file.name,
            mimeType: file.type || 'image/svg+xml',
            contentBase64: content,
            category: 'TRAIN_PHOTO',
            altEn: file.name,
            altBn: file.name,
          }),
        });
        const data = await res.json();
        if (data.isDuplicate) {
          setUploadFeedback(`Notice: Duplicate file detected. Reusing existing asset.`);
        } else {
          setUploadFeedback(`Uploaded successfully!`);
        }
        await fetchMedia();
        if (data.media) {
          setSelectedAsset(data.media);
        }
        setActiveTab('LIBRARY');
      } catch (err: any) {
        setUploadFeedback(`Upload failed: ${err.message}`);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl w-full max-w-5xl h-[80vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
          <div>
            <h3 className="font-headline font-bold text-lg text-on-surface">{title}</h3>
            <p className="text-xs text-on-surface-variant">WordPress-Style Centralized Railway Media Library</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface-container text-on-surface"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 border-b border-outline-variant flex gap-6 bg-surface">
          <button
            onClick={() => setActiveTab('LIBRARY')}
            className={`py-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'LIBRARY'
                ? 'border-emerald-green text-emerald-green'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Media Library ({mediaList.length})
          </button>
          <button
            onClick={() => setActiveTab('UPLOAD')}
            className={`py-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'UPLOAD'
                ? 'border-emerald-green text-emerald-green'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Upload New File
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex">
          {activeTab === 'LIBRARY' ? (
            <div className="flex-1 flex flex-col h-full">
              {/* Search & Filter Toolbar */}
              <div className="p-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest">
                <div className="flex items-center gap-2 flex-1 max-w-md">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by filename or description..."
                    className="w-full h-9 px-3 rounded-lg border border-outline-variant text-xs bg-surface focus:outline-none focus:ring-1 focus:ring-emerald-green"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-9 px-2.5 rounded-lg border border-outline-variant text-xs bg-surface font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-green"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="LOGO">Logos &amp; Crests</option>
                    <option value="HERO_BANNER">Hero Banners</option>
                    <option value="TRAIN_PHOTO">Train Photographs</option>
                    <option value="STATION_PHOTO">Station &amp; Route Photos</option>
                    <option value="PAYMENT_ICON">Payment Gateways</option>
                    <option value="NOTICE_ATTACHMENT">Notice Attachments</option>
                  </select>
                </div>
              </div>

              {/* Grid + Preview Split Pane */}
              <div className="flex-1 flex overflow-hidden">
                {/* Media Grid */}
                <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {mediaList.map((asset) => {
                    const isSelected = selectedAsset?.id === asset.id;
                    return (
                      <div
                        key={asset.id}
                        onClick={() => setSelectedAsset(asset)}
                        className={`group relative rounded-xl border p-2 cursor-pointer transition-all aspect-square flex flex-col items-center justify-center bg-surface overflow-hidden ${
                          isSelected
                            ? 'border-emerald-green ring-2 ring-emerald-green bg-emerald-50/50'
                            : 'border-outline-variant hover:border-emerald-green'
                        }`}
                      >
                        <img
                          src={asset.publicUrl}
                          alt={asset.altTextEn}
                          className="max-h-[85%] max-w-[85%] object-contain"
                        />
                        <span className="text-[10px] text-on-surface-variant truncate w-full text-center mt-1">
                          {asset.filename}
                        </span>

                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-green text-white flex items-center justify-center text-xs">
                            ✓
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Sidebar Preview Pane */}
                {selectedAsset && (
                  <div className="w-72 border-l border-outline-variant bg-surface-container-low p-4 overflow-y-auto space-y-4">
                    <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">Attachment Details</h4>
                    <div className="h-40 rounded-lg bg-surface border border-outline-variant flex items-center justify-center p-2 overflow-hidden">
                      <img
                        src={selectedAsset.publicUrl}
                        alt={selectedAsset.altTextEn}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="space-y-1.5 text-xs text-on-surface-variant">
                      <p><strong className="text-on-surface">File:</strong> {selectedAsset.filename}</p>
                      <p><strong className="text-on-surface">Dimensions:</strong> {selectedAsset.width || 800} × {selectedAsset.height || 450}</p>
                      <p><strong className="text-on-surface">Type:</strong> {selectedAsset.mimeType}</p>
                      <p><strong className="text-on-surface">Category:</strong> {selectedAsset.category}</p>
                      <p className="truncate"><strong className="text-on-surface">SHA-256:</strong> {selectedAsset.sha256Hash.slice(0, 16)}...</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-on-surface block">Alt Text (English)</label>
                      <input
                        type="text"
                        value={selectedAsset.altTextEn}
                        readOnly
                        className="w-full text-xs p-1.5 rounded border border-outline-variant bg-surface"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            // Upload New File Pane
            <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-green flex items-center justify-center">
                <span className="material-symbols-outlined text-4xl">cloud_upload</span>
              </div>
              <div className="text-center space-y-1">
                <h4 className="font-bold text-sm text-on-surface">Drop files anywhere to upload</h4>
                <p className="text-xs text-on-surface-variant">SVG, PNG, JPG supported up to 10MB</p>
              </div>

              <label className="px-4 py-2 rounded-lg bg-emerald-green text-white text-xs font-bold cursor-pointer hover:bg-emerald-800 transition-colors">
                <span>Select Files from Disk</span>
                <input type="file" onChange={handleFileUpload} accept="image/*,.svg" className="hidden" />
              </label>

              {uploading && (
                <div className="flex items-center gap-2 text-xs text-emerald-green font-bold">
                  <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                  <span>Hashing with SHA-256 &amp; saving to Media Library...</span>
                </div>
              )}

              {uploadFeedback && (
                <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded border border-emerald-300">
                  {uploadFeedback}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-6 py-3 border-t border-outline-variant flex items-center justify-between bg-surface-container-low">
          <div className="text-xs text-on-surface-variant">
            {selectedAsset ? `Selected: ${selectedAsset.filename}` : 'Select an image from the library'}
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              disabled={!selectedAsset}
              onClick={() => {
                if (selectedAsset) {
                  onSelect(selectedAsset);
                  onClose();
                }
              }}
              className="px-5 py-1.5 rounded-lg bg-emerald-green text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 transition-colors"
            >
              Use Selected Media
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
