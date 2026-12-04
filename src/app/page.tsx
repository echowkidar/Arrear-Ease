
"use client";
import { useEffect } from 'react'
import React from "react";
import { useForm, useFormContext, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { format, addMonths, differenceInCalendarMonths, getDaysInMonth, startOfMonth, endOfMonth, startOfDay, endOfDay, max, min, isWithinInterval, differenceInDays, addDays } from "date-fns";
import { AIValidationModal } from "@/components/ai-validation-modal";
import { RatesMatrixViewerModal } from "@/components/rates-matrix-viewer-modal";
import { AIPricingModal } from "@/components/ai-pricing-modal";
import { DocumentScannerModal } from "@/components/document-scanner-modal";
import { PayFixationPanel, makePending, releasePending, uploadPending, type PendingPayFixation } from "@/components/pay-fixation-panel";
import { allowancePeriodNotes, allowanceNoteText } from "@/lib/allowance-periods";
import { APPOINTED_OPTIONS, shortAppointedReason } from "@/lib/appointed";
import { AppointedAsEditor } from "@/components/appointed-as-editor";
import { deleteAllPayFixations, reassignPayFixations } from "@/lib/pay-fixation-data";
import { AIAuditReportModal, AIAuditResult } from "@/components/ai-audit-report-modal";
import { useSubscription } from "@/context/subscription-context";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import {
  User,
  Building,
  CalendarDays,
  FileText,
  Download,
  Calculator,
  Info,
  Settings,
  Save,
  FolderOpen,
  ListChecks,
  Images,
  Trash2,
  Loader2,
  Wifi,
  WifiOff,
  CloudUpload,
  Copy,
  Edit,
  LogOut,
  Users,
  X,
  History,
  TrendingUp,
  Camera,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  TableProperties,
  ShieldCheck,
  ArrowRightLeft,
  UserCheck,
  RotateCcw,
} from "lucide-react";
import { db, auth as firebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

// Adds the signed-in user's Firebase ID token so API routes can verify the caller.
const getAuthHeaders = async (): Promise<Record<string, string>> => {
  try {
    const token = await firebaseAuth?.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
};
import { collection, addDoc, getDocs, getDoc, doc, deleteDoc, Timestamp, writeBatch, setDoc, updateDoc, query, where, serverTimestamp } from "firebase/firestore";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter as UiTableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  useFormField,
} from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cpcData, fifthCpcCcaSlabs, fifthCpcTraSlabs, calculate5thCpcIncrement } from "@/lib/cpc-data";
import { Rate, useRates } from "@/context/rates-context";
import {
  createArrearEngine,
  formSchema,
  salaryComponentSchema,
  type ArrearFormData,
  type StatementComponent,
  type StatementRow,
  type StatementTotals,
} from "@/lib/arrear-engine";
import {
  CITY_PRESETS,
  DEFAULT_CITY_SETTINGS,
  FIFTH_CPC_CITY_CLASSES,
  HRA_CITY_CLASSES,
  TA_CITY_TYPES,
  cityLabel,
  resolveCitySettings,
} from "@/lib/city-class";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/context/auth-context";
import { AuthModal } from "@/components/auth-modals";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type EmployeeInfo = Partial<ArrearFormData>;

type FixationPeriod = {
  id: string;
  formData: ArrearFormData;
  rows: StatementRow[];
  totals: StatementTotals;
};

type SavedStatement = {
  id: string;
  isLocal?: boolean;
  savedAt: string;
  /** First save (savedAt changes on every update). Old statements do not have it. */
  createdAt?: string;
  lastAccessedAt?: string;
  rows: StatementRow[];
  totals: StatementTotals;
  employeeInfo: EmployeeInfo;
  periods?: FixationPeriod[];
  proformaImage?: string;
  proformaDetails?: {
    fullTextSummary?: string;
    orderClauses?: string;
  };
  aiAuditResult?: AIAuditResult;
  userId?: string;
  userName?: string;
  userEmail?: string;
};

const INCREMENT_MONTHS = [
  { value: "1", label: "January" },
  { value: "7", label: "July" },
];

const ALL_INCREMENT_MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const FIRESTORE_STATEMENTS_COLLECTION = "savedStatements";
const LOCALSTORAGE_STATEMENTS_KEY = "arrearEase_savedStatements";

const sanitizeForFirebase = (obj: any): any => {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeForFirebase(item));
  }

  if (obj instanceof Date) {
    return Timestamp.fromDate(obj);
  }

  const newObj: { [key: string]: any } = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
      newObj[key] = sanitizeForFirebase(obj[key]);
    }
  }
  return newObj;
};

// A completely empty form (also used by "Clear Form"). Selects use '' (not
// undefined) so they visibly reset to their placeholder.
const emptySalarySide = () => ({
  cpc: "7th" as any,
  basicPay: '' as any,
  payLevel: '',
  incrementMonth: '',
  incrementDate: null,
  fixedBasicPayApplicable: false,
  fixedBasicPayValue: '' as any,
  fixedBasicPayFromDate: null,
  fixedBasicPayToDate: null,
  daApplicable: true,
  daFixedRateApplicable: false,
  daFixedRate: '' as any,
  daFixedRateFromDate: null,
  daFixedRateToDate: null,
  hraApplicable: true,
  hraFromDate: null,
  hraToDate: null,
  hraFixedRateApplicable: false,
  hraFixedRate: '' as any,
  hraFixedRateFromDate: null,
  hraFixedRateToDate: null,
  npaApplicable: false,
  npaFromDate: null,
  npaToDate: null,
  taApplicable: false,
  doubleTaApplicable: false,
  taFromDate: null,
  taToDate: null,
  taFixedRateApplicable: false,
  taFixedRate: '' as any,
  taFixedRateFromDate: null,
  taFixedRateToDate: null,
  otherAllowanceName: "",
  otherAllowance: '' as any,
  otherAllowanceFromDate: null,
  otherAllowanceToDate: null,
  otherAllowanceFixedRateApplicable: false,
  otherAllowanceFixedRate: '' as any,
  otherAllowanceFixedRateFromDate: null,
  otherAllowanceFixedRateToDate: null,
  refixedBasicPay: '' as any,
  refixedBasicPayDate: null,
});

const buildEmptyFormValues = (): any => ({
  employeeId: "",
  employeeName: "",
  designation: "",
  department: "",
  appointedAs: "",
  fromDate: null,
  toDate: null,
  payFixationRef: "",
  salaryRegisterNo: "",
  remark: "",
  ...DEFAULT_CITY_SETTINGS,
  paid: emptySalarySide(),
  toBePaid: emptySalarySide(),
});

const withoutUndefined = (o: any) =>
  Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined));

/** Fills every missing field so that form.reset() never leaves stale values behind. */
const normalizeFormValues = (v: any): any => {
  const empty = buildEmptyFormValues();
  return {
    ...empty,
    ...withoutUndefined(v),
    paid: { ...empty.paid, ...withoutUndefined(v?.paid) },
    toBePaid: { ...empty.toBePaid, ...withoutUndefined(v?.toBePaid) },
  };
};

/** "YYYY-MM-DD" from the AI as a local date (avoids time-zone day shifts). */
const parseLocalYmd = (v: unknown): Date | null => {
  if (!v) return null;
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(String(v));
  return isNaN(d.getTime()) ? null : d;
};

const FormDateInput = ({ field, label, onDateSelect }: { field: any, label?: string, onDateSelect?: (date: Date | undefined) => void }) => {
  const [open, setOpen] = React.useState(false);
  const { name } = useFormField();
  const form = useFormContext();
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    // null (not undefined): with undefined react-hook-form shows the field's default
    // value again, so a date loaded from a saved statement could not be cleared.
    form.setValue(name, null, { shouldDirty: true, shouldValidate: true });
    if (onDateSelect) onDateSelect(undefined);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
          <CalendarDays className="mr-2 h-4 w-4" />
          {field.value ? format(new Date(field.value), "PPP") : <span>{label || 'Pick a date'}</span>}
          {field.value && (
            <span
              role="button"
              aria-label="Clear date"
              className="ml-auto p-1 rounded-full hover:bg-muted"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleClear}
            >
              <X className="h-4 w-4" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={field.value ? new Date(field.value) : undefined}
          onSelect={(date) => {
            // Clicking the already-selected day returns undefined — keep the date
            // (use "Clear Date" to remove it).
            if (!date) { setOpen(false); return; }
            field.onChange(date);
            if (onDateSelect) onDateSelect(date);
            setOpen(false);
          }}
          defaultMonth={field.value ? new Date(field.value) : undefined}
          captionLayout="dropdown-buttons"
          fromYear={1990}
          toYear={2050}
        />
        <div className="p-2 border-t border-border">
          <Button 
            type="button"
            variant="ghost" 
            className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
            onClick={handleClear}
          >
            Clear Date
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};


const FixedRateFields = ({ type, name, isAmount }: { type: 'paid' | 'toBePaid', name: 'da' | 'hra' | 'ta' | 'otherAllowance' | 'npa', isAmount?: boolean }) => {
  const form = useFormContext();
  const isFixedRateApplicable = form.watch(`${type}.${name}FixedRateApplicable`);

  React.useEffect(() => {
    if (!isFixedRateApplicable) {
      // '' / null rather than undefined, so values of a loaded statement do not come back.
      // Only clear a value that is really there: clearing an already empty field (0 / '')
      // must not mark the form as changed, or Save would ask to recalculate again.
      const clear = (key: string, empty: '' | null) => {
        const v = form.getValues(key);
        if (v !== undefined && v !== null && v !== '' && v !== 0) form.setValue(key, empty, { shouldDirty: true });
      };
      clear(`${type}.${name}FixedRate`, '');
      clear(`${type}.${name}FixedRateFromDate`, null);
      clear(`${type}.${name}FixedRateToDate`, null);
    }
  }, [isFixedRateApplicable, form, type, name]);

  return (
    <div className="space-y-4 rounded-md border p-4 bg-muted/20 mt-4">
      <FormField
        control={form.control}
        name={`${type}.${name}FixedRateApplicable`}
        render={({ field }) => (
          <FormItem className="flex flex-row items-center justify-between">
            <FormLabel>Override with Fixed Rate</FormLabel>
            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
          </FormItem>
        )}
      />
      {isFixedRateApplicable && (
        <div className="space-y-4 pt-2">
          <FormField
            control={form.control}
            name={`${type}.${name}FixedRate`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Fixed {isAmount ? 'Amount' : 'Rate (%)'}</FormLabel>
                <FormControl><Input type="number" placeholder={isAmount ? "e.g., 3600" : "e.g., 10"} {...field} value={field.value ?? ''} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <FormField
              control={form.control}
              name={`${type}.${name}FixedRateFromDate`}
              render={({ field }) => (
                <FormItem>
                  <FormDateInput field={field} label="From Date" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`${type}.${name}FixedRateToDate`}
              render={({ field }) => (
                <FormItem>
                  <FormDateInput field={field} label="To Date" />
                </FormItem>
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
};


const AllowanceField = ({ type, name, label }: { type: 'paid' | 'toBePaid', name: 'hra' | 'npa', label: string }) => {
  const form = useFormContext();
  const isApplicable = form.watch(`${type}.${name}Applicable`);

  return (
    <>
      <FormField
        control={form.control}
        name={`${type}.${name}Applicable`}
        render={({ field }) => (
          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
            <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <FormLabel className="font-normal">{label}</FormLabel>
          </FormItem>
        )}
      />
      {isApplicable && (
        <div className="space-y-2 pl-7 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <FormField
              control={form.control}
              name={`${type}.${name}FromDate`}
              render={({ field }) => (
                <FormItem>
                  <FormDateInput field={field} label="From Date" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`${type}.${name}ToDate`}
              render={({ field }) => (
                <FormItem>
                  <FormDateInput field={field} label="To Date" />
                </FormItem>
              )}
            />
          </div>
          <FixedRateFields type={type} name={name} />
        </div>
      )}
    </>
  );
};

// Note: Debug useEffect removed — was incorrectly placed outside a React component.

const compressImage = (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // 2000px keeps small print on an A4 proforma readable for the AI
        const MAX_WIDTH = 2000;
        const MAX_HEIGHT = 2000;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const newFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(newFile);
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          0.85
        );
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};
export default function Home() {
  const [aiScannedData, setAiScannedData] = React.useState<any>(null);
  const [isAiModalOpen, setIsAiModalOpen] = React.useState(false);
  const [showDiffToast, setShowDiffToast] = React.useState<{ show: boolean, diff: number }>({ show: false, diff: 0 });
  const [statement, setStatement] = React.useState<Omit<SavedStatement, 'id' | 'savedAt' | 'isLocal'> | null>(null);
  const [savedStatements, setSavedStatements] = React.useState<SavedStatement[]>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  // Salary Components tab: "Already Paid" opens by default (and after Load / Clear / Add Period)
  const [salaryTab, setSalaryTab] = React.useState<'paid' | 'toBePaid'>('paid');
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc' | null>(null);
  const [isLoadDialogOpen, setLoadDialogOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isOnline, setIsOnline] = React.useState(true);
  const [dbConfigured] = React.useState(isFirebaseConfigured());
  const [loadedStatementId, setLoadedStatementId] = React.useState<string | null>(null);
  const [allowBasicPayAutoFill, setAllowBasicPayAutoFill] = React.useState(false);
  const [isScanning, setIsScanning] = React.useState(false);
  const [currentPeriodIndex, setCurrentPeriodIndex] = React.useState(0);
  const [basicPayWarning, setBasicPayWarning] = React.useState<{ show: boolean, basicPay: number, payLevel: string, fieldName?: any, suggestedLevels?: string[] } | null>(null);
  const [isRatesMatrixOpen, setIsRatesMatrixOpen] = React.useState(false);
  const [isPricingModalOpen, setIsPricingModalOpen] = React.useState(false);
  const [isAuditReportOpen, setIsAuditReportOpen] = React.useState(false);
  const [auditResult, setAuditResult] = React.useState<AIAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = React.useState(false);
  const [scannedImageBase64, setScannedImageBase64] = React.useState<string | null>(null);
  // Pay fixation pages waiting to be saved with the statement (see PayFixationPanel)
  const [pendingPayFix, setPendingPayFixState] = React.useState<PendingPayFixation[]>([]);
  const pendingPayFixRef = React.useRef<PendingPayFixation[]>([]);
  const setPendingPayFix = (next: PendingPayFixation[]) => {
    pendingPayFixRef.current = next;
    setPendingPayFixState(next);
  };
  const clearPendingPayFix = () => {
    releasePending(pendingPayFixRef.current);
    setPendingPayFix([]);
  };
  const [payFixRefresh, setPayFixRefresh] = React.useState(0);
  const [scannedProformaDetails, setScannedProformaDetails] = React.useState<{ fullTextSummary?: string; orderClauses?: string } | null>(null);
  const [isViewDocumentModalOpen, setIsViewDocumentModalOpen] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const { user, authStatus, loading, logout, openAuthModal } = useAuth();
  const { canPrompt: canInstall, showIosHint, install: installApp } = useInstallPrompt();
  const { toast } = useToast();
  const { daRates, hraRates, npaRates, taRates, da6thRates, sixthCpcConfig, da5thRates, fifthCpcConfig, setFifthCpcConfig } = useRates();
  const { hasCredits, isUnlimited, credits } = useSubscription();

  const isAdmin = user?.email === "amulivealigarh@gmail.com";

  const [registeredUsers, setRegisteredUsers] = React.useState<{ uid: string; displayName: string; email: string }[]>([]);
  const [assignedOwner, setAssignedOwner] = React.useState<{ uid: string; displayName: string; email: string } | null>(null);
  const [reassignStmt, setReassignStmt] = React.useState<SavedStatement | null>(null);
  const [selectedNewOwnerUid, setSelectedNewOwnerUid] = React.useState<string>("admin");
  const [isReassigning, setIsReassigning] = React.useState(false);
  const [statementToDelete, setStatementToDelete] = React.useState<SavedStatement | null>(null);
  const [isDeletingStatement, setIsDeletingStatement] = React.useState(false);

  React.useEffect(() => {
    if (authStatus === "authenticated" && isAdmin && dbConfigured && db) {
      const fetchRegisteredUsers = async () => {
        try {
          const snap = await getDocs(collection(db!, "users"));
          const usersList = snap.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              uid: docSnap.id,
              displayName: data.displayName || data.name || "User",
              email: data.email || "",
            };
          });
          usersList.sort((a, b) => (a.displayName || a.email).localeCompare(b.displayName || b.email));
          setRegisteredUsers(usersList);
        } catch (err) {
          console.error("Failed to fetch registered users for admin:", err);
        }
      };
      fetchRegisteredUsers();
    }
  }, [authStatus, isAdmin, dbConfigured]);

  const activeCols = React.useMemo(() => {
    if (!statement || !statement.rows || statement.rows.length === 0) {
      return { hra: true, npa: true, ta: true, other: true };
    }
    return {
      hra: statement.rows.some(r => (r.drawn?.hra || 0) !== 0 || (r.due?.hra || 0) !== 0),
      npa: statement.rows.some(r => (r.drawn?.npa || 0) !== 0 || (r.due?.npa || 0) !== 0),
      ta: statement.rows.some(r => (r.drawn?.ta || 0) !== 0 || (r.due?.ta || 0) !== 0),
      other: statement.rows.some(r => (r.drawn?.other || 0) !== 0 || (r.due?.other || 0) !== 0),
    };
  }, [statement]);

  const subColsCount = React.useMemo(() => {
    return 3 + (activeCols.hra ? 1 : 0) + (activeCols.npa ? 1 : 0) + (activeCols.ta ? 1 : 0) + (activeCols.other ? 1 : 0);
  }, [activeCols]);

  const isDrawnDpIncluded = React.useMemo(() => {
    if (!statement?.rows) return false;
    return statement.rows.some(
      r => Boolean(r.drawn?.basicDisplay && r.drawn.basicDisplay.includes('+')) ||
           Boolean(r.drawn?.dp && r.drawn.dp > 0 && fifthCpcConfig.mergeDpInBasic)
    );
  }, [statement, fifthCpcConfig.mergeDpInBasic]);

  const isDueDpIncluded = React.useMemo(() => {
    if (!statement?.rows) return false;
    return statement.rows.some(
      r => Boolean(r.due?.basicDisplay && r.due.basicDisplay.includes('+')) ||
           Boolean(r.due?.dp && r.due.dp > 0 && fifthCpcConfig.mergeDpInBasic)
    );
  }, [statement, fifthCpcConfig.mergeDpInBasic]);

  const colWidths = React.useMemo(() => {
    const hasMergedDp = isDrawnDpIncluded || isDueDpIncluded;
    const weights = {
      month: 6.8,
      basic: hasMergedDp ? 8.2 : 6.7,
      da: 6.2,
      hra: activeCols.hra ? 6.2 : 0,
      npa: activeCols.npa ? 4.8 : 0,
      ta: activeCols.ta ? 4.8 : 0,
      other: activeCols.other ? 4.8 : 0,
      total: 9.3,
      diff: 7.6,
    };

    const sideSum = weights.basic + weights.da + weights.hra + weights.npa + weights.ta + weights.other + weights.total;
    const totalWeight = weights.month + sideSum * 2 + weights.diff;

    const pct = (w: number) => `${((w / totalWeight) * 100).toFixed(1)}%`;

    return {
      month: pct(weights.month),
      basic: pct(weights.basic),
      da: pct(weights.da),
      hra: pct(weights.hra),
      npa: pct(weights.npa),
      ta: pct(weights.ta),
      other: pct(weights.other),
      total: pct(weights.total),
      diff: pct(weights.diff),
    };
  }, [activeCols, statement]);

  // Pay Fixation Reference check:
  // If user only wrote one reference (or all periods share the same reference), print it only once in the header.
  // If different references exist for different periods, print each reference on its respective period line.
  const { commonPayFixationRef, hasMultipleDistinctRefs } = React.useMemo(() => {
    if (!statement) return { commonPayFixationRef: null, hasMultipleDistinctRefs: false };
    const refs: string[] = [];
    if (statement.periods && statement.periods.length > 0) {
      statement.periods.forEach(p => {
        const r = p.formData.payFixationRef?.trim();
        if (r && !refs.includes(r)) {
          refs.push(r);
        }
      });
    }
    const empRef = statement.employeeInfo.payFixationRef?.trim();
    if (empRef && !refs.includes(empRef)) {
      refs.push(empRef);
    }
    const hasMultiple = refs.length > 1;
    const commonRef = refs.length === 1 ? refs[0] : (!hasMultiple && refs.length > 0 ? refs[0] : null);
    return { commonPayFixationRef: commonRef, hasMultipleDistinctRefs: hasMultiple };
  }, [statement]);

  React.useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  React.useEffect(() => {
    if (user?.uid && dbConfigured && db) {
      getDoc(doc(db, "users", user.uid)).then(snap => {
        if (snap.exists()) {
          const data = snap.data();
          setAllowBasicPayAutoFill(data.allowBasicPayAutoFill === true || user.email === "amulivealigarh@gmail.com");
        }
      }).catch(err => console.error("Error fetching user doc:", err));
    } else {
      setAllowBasicPayAutoFill(false);
    }
  }, [user, dbConfigured]);

  const getLocalStatements = (): SavedStatement[] => {
    try {
      if (typeof window === 'undefined') return [];
      const localData = localStorage.getItem(LOCALSTORAGE_STATEMENTS_KEY);
      return localData ? JSON.parse(localData) : [];
    } catch (error) {
      console.error("Failed to read local statements:", error);
      return [];
    }
  }

  const saveLocalStatements = (statements: SavedStatement[]) => {
    try {
      if (typeof window === 'undefined') return;
      localStorage.setItem(LOCALSTORAGE_STATEMENTS_KEY, JSON.stringify(statements));
    } catch (error) {
      console.error("Failed to save local statements:", error);
    }
  }

  const syncLocalToServer = async () => {
    if (!isOnline || !dbConfigured || !db || authStatus !== 'authenticated' || !user?.uid) return;

    const localStatements = getLocalStatements();
    const localOnly = localStatements.filter(s => s.isLocal && !s.userId);

    if (localOnly.length === 0) return;

    setIsLoading(true);
    try {
      const batch = writeBatch(db!);
      const syncedIds = new Set();
      localOnly.forEach(stmt => {
        const { isLocal, ...serverStmt } = stmt;
        const docRef = doc(db!, FIRESTORE_STATEMENTS_COLLECTION, stmt.id);
        batch.set(docRef, sanitizeForFirebase({ ...serverStmt, userId: user.uid, userName: user.displayName || undefined, userEmail: user.email || undefined }));
        syncedIds.add(stmt.id);
      });
      await batch.commit();

      const updatedLocalStatements = localStatements.map(s => syncedIds.has(s.id) ? { ...s, isLocal: false, userId: user.uid, userName: user.displayName || undefined, userEmail: user.email || undefined } : s);
      saveLocalStatements(updatedLocalStatements);

      toast({
        title: "Sync Complete",
        description: `${localOnly.length} locally saved statement(s) have been synced to your account.`
      });
      await fetchSavedStatements();
    } catch (error) {
      console.error("Failed to sync statements:", error);
      toast({ variant: "destructive", title: "Sync Failed", description: "Could not sync local changes to the database." });
    }
    setIsLoading(false);
  };

  const processFirestoreDataRecursive = (data: any): any => {
    if (!data) return data;

    if (Array.isArray(data)) {
      return data.map(item => processFirestoreDataRecursive(item));
    }

    if (typeof data === 'object' && data !== null && !Array.isArray(data) && !(data instanceof Date)) {

      if (typeof data.seconds === 'number' && typeof data.nanoseconds === 'number') {
        try {
          return new Timestamp(data.seconds, data.nanoseconds).toDate();
        } catch (e) {
          return data;
        }
      }


      const newObj: { [key: string]: any } = {};
      for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
          newObj[key] = processFirestoreDataRecursive(data[key]);
        }
      }
      return newObj;
    }


    if (typeof data === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(data)) {
      const d = new Date(data);
      if (!isNaN(d.getTime())) return d;
    }

    return data;
  };

  const fetchSavedStatements = async () => {
    if (authStatus !== 'authenticated') return;
    setIsLoading(true);
    let allStatements: SavedStatement[] = [];


    if (!isOnline) {
      const localStatements = getLocalStatements();
      const filterFn = isAdmin ? () => true : (s: SavedStatement) => s.userId === user?.uid;
      allStatements.push(...localStatements.filter(filterFn));
    }

    if (isOnline && dbConfigured && db && user?.uid) {
      try {
        const statementsQuery = isAdmin
          ? collection(db, FIRESTORE_STATEMENTS_COLLECTION)
          : query(collection(db, FIRESTORE_STATEMENTS_COLLECTION), where("userId", "==", user.uid));

        const querySnapshot = await getDocs(statementsQuery);
        const serverStatements: SavedStatement[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();

          const processedData = processFirestoreDataRecursive(data);
          const { employeeInfo, ...restOfData } = processedData;

          const toISOStringSafe = (dateValue: any) => {
            if (dateValue instanceof Date) return dateValue.toISOString();
            if (typeof dateValue === 'string') return dateValue;
            if (dateValue && typeof dateValue.seconds === 'number') {
              return new Timestamp(dateValue.seconds, dateValue.nanoseconds).toDate().toISOString();
            }
            return '';
          }

          serverStatements.push({
            id: docSnap.id,
            savedAt: toISOStringSafe(processedData.savedAt),
            createdAt: toISOStringSafe(processedData.createdAt) || undefined,
            lastAccessedAt: toISOStringSafe(processedData.lastAccessedAt),
            rows: restOfData.rows,
            totals: restOfData.totals,
            periods: restOfData.periods,
            employeeInfo: employeeInfo,
            isLocal: false,
            userId: data.userId,
            userName: data.userName,
            userEmail: data.userEmail
          });
        });
        allStatements = serverStatements;
        saveLocalStatements(allStatements);

      } catch (error) {
        console.error("Could not load saved statements from Firestore:", error);
        if (error instanceof Error && (error as any).code === 'unavailable') {
          toast({
            title: "Offline Mode",
            description: "Displaying locally saved statements. Will sync when online.",
          });
          const localStatements = getLocalStatements();
          const filterFn = isAdmin ? () => true : (s: SavedStatement) => s.userId === user?.uid;
          allStatements.push(...localStatements.filter(filterFn));

        } else {
          toast({
            variant: "destructive",
            title: "Load Failed",
            description: "Could not fetch statements from the database. Showing local data.",
          });
          const localStatements = getLocalStatements();
          const filterFn = isAdmin ? () => true : (s: SavedStatement) => s.userId === user?.uid;
          allStatements.push(...localStatements.filter(filterFn));
        }
      }
    }

    allStatements.sort((a, b) => {
      const aAccessed = a.lastAccessedAt ? new Date(a.lastAccessedAt).getTime() : 0;
      const bAccessed = b.lastAccessedAt ? new Date(b.lastAccessedAt).getTime() : 0;
      const aSaved = a.savedAt ? new Date(a.savedAt).getTime() : 0;
      const bSaved = b.savedAt ? new Date(b.savedAt).getTime() : 0;

      if (bAccessed !== aAccessed) {
        return bAccessed - aAccessed;
      }
      return bSaved - aSaved;
    });

    setSavedStatements(allStatements);
    setIsLoading(false);
  };

  React.useEffect(() => {
    if (isLoadDialogOpen && authStatus === 'authenticated') {
      fetchSavedStatements();
    }
  }, [isLoadDialogOpen, authStatus, isAdmin]);

  // "/?statement=<id>" (link from Arrear Summaries) opens that saved statement.
  const pendingOpenIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = new URLSearchParams(window.location.search).get('statement');
    if (id) pendingOpenIdRef.current = id;
  }, []);
  React.useEffect(() => {
    if (authStatus === 'authenticated' && pendingOpenIdRef.current) fetchSavedStatements();
  }, [authStatus, isAdmin]);

  React.useEffect(() => {
    if (isOnline && dbConfigured && authStatus === 'authenticated') {
      syncLocalToServer();
    }
  }, [isOnline, dbConfigured, authStatus]);

  const form = useForm<ArrearFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: buildEmptyFormValues(),
    // onInvalid() opens the right salary tab and focuses the field itself
    shouldFocusError: false,
  });

  const { dirtyFields } = form.formState;
  // Worked out on every render: react-hook-form updates dirtyFields in place, so a
  // memo keyed on it kept an old answer (Recalculate stayed disabled after an edit).
  const isCalcFieldDirty = Object.keys(dirtyFields).some(
    (key) => !['employeeId', 'employeeName', 'designation', 'department', 'payFixationRef', 'salaryRegisterNo', 'remark', 'appointedAs'].includes(key)
  );

  const watchedEmployeeId = form.watch("employeeId");
  const watchedEmployeeName = form.watch("employeeName");
  React.useEffect(() => {
    const fetchEmployeeData = async () => {
      if (watchedEmployeeId && watchedEmployeeId.length === 5) {
        // Employee lookup needs a signed-in user
        if (!firebaseAuth?.currentUser) return;
        try {
          const response = await fetch(`/api/employee/${watchedEmployeeId}`, {
            headers: await getAuthHeaders(),
          });
          if (response.ok) {
            const data = await response.json();
            form.setValue("employeeName", data.name || "");
            form.setValue("designation", data.designation || "");
            form.setValue("department", data.department || "");
            form.setValue("salaryRegisterNo", data.salary_register_no ? data.salary_register_no.slice(3) : "");
            toast({
              title: "Employee Found",
              description: "Details auto-filled successfully.",
            });
          } else if (response.status === 404) {
            toast({
              variant: "destructive",
              title: "Not Found",
              description: "No employee found with this ID.",
            });
          }
        } catch (error) {
          console.error("Error fetching employee:", error);
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to fetch employee details.",
          });
        }
      }
    };
    fetchEmployeeData();
  }, [watchedEmployeeId, form, toast]);

  const watchedFromDate = form.watch("fromDate");
  const watchedCity = resolveCitySettings({
    hraCityClass: form.watch("hraCityClass"),
    taCityType: form.watch("taCityType"),
    fifthCpcCityClass: form.watch("fifthCpcCityClass"),
  });
  const currentCityPresetId = CITY_PRESETS.find(p =>
    p.settings.hraCityClass === watchedCity.hraCityClass &&
    p.settings.taCityType === watchedCity.taCityType &&
    p.settings.fifthCpcCityClass === watchedCity.fifthCpcCityClass
  )?.id ?? "custom";
  const applyCityPreset = (presetId: string) => {
    const preset = CITY_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    form.setValue("hraCityClass", preset.settings.hraCityClass, { shouldDirty: true });
    form.setValue("taCityType", preset.settings.taCityType, { shouldDirty: true });
    form.setValue("fifthCpcCityClass", preset.settings.fifthCpcCityClass, { shouldDirty: true });
  };
  React.useEffect(() => {
    const fetchBasicPayHistory = async () => {
      if (!allowBasicPayAutoFill) return;
      if (watchedEmployeeId && watchedEmployeeId.length === 5 && watchedFromDate) {
        const dateObj = new Date(watchedFromDate);
        const month = dateObj.getMonth() + 1;
        const year = dateObj.getFullYear();
        try {
          const response = await fetch(`/api/employee/${watchedEmployeeId}/history?month=${month}&year=${year}`, {
            headers: await getAuthHeaders(),
          });
          if (response.ok) {
            const data = await response.json();
            if (data.basic_sal) {
              form.setValue("paid.basicPay", data.basic_sal);

              if (data.grade_pay) {
                const currentCpc = form.getValues("paid.cpc");
                if (currentCpc === "7th") {
                  const gpLevelMatch = cpcData["6th"].payLevels.find((pl: any) => pl.gradePay === Number(data.grade_pay));
                  if (gpLevelMatch) {
                    form.setValue("paid.payLevel", gpLevelMatch.level as any);
                  }
                }
              }

              toast({
                title: "Data Found",
                description: `Auto-filled Basic Pay and Level for ${month}/${year}.`,
              });
            }
          }
        } catch (error) {
          console.error("Error fetching basic pay:", error);
        }
      }
    };
    fetchBasicPayHistory();
  }, [watchedEmployeeId, watchedFromDate, form, toast, allowBasicPayAutoFill]);

  const getPayLevels = (cpc: '5th' | '6th' | '7th' | undefined) => {
    if (!cpc) return [];
    return cpcData[cpc].payLevels.map((pl: any) => ({
      value: pl.level,
      label: cpc === '5th' ? `${pl.scale} (${pl.payBand})` : cpc === '6th' ? (pl.gradePay ? `GP ${pl.gradePay} (${pl.payBand})` : `${pl.level === "AL-15" ? "AL-15 HAG" : pl.level} (${pl.payBand})`) : `Level ${pl.level}`
    }));
  };

  const getPayLevelDisplay = (cpc?: string, level?: string) => {
    if (!level) return '';
    if (cpc === '5th') {
      const pl = cpcData['5th']?.payLevels?.find((p: any) => String(p.level) === String(level));
      if (pl) return `${pl.scale}`;
      return `Scale ${level}`;
    }
    if (cpc === '6th') {
      const pl = cpcData['6th']?.payLevels?.find((p: any) => String(p.level) === String(level));
      if (pl) return (pl.gradePay ? `GP ${pl.gradePay} (${pl.payBand})` : `${pl.level === "AL-15" ? "AL-15 HAG" : pl.level} (${pl.payBand})`);
      return `Level ${level}`;
    }
    return String(level).startsWith('Level') || String(level).startsWith('AL-') || String(level).startsWith('GP') ? String(level) : `Level ${level}`;
  };
  // Pure calculation engine (src/lib/arrear-engine.ts), fed with the current rate masters
  const { generatePeriodRows } = createArrearEngine({
    daRates, hraRates, npaRates, taRates, da6thRates, sixthCpcConfig, da5thRates, fifthCpcConfig,
  });

  const handlePrint = () => {
    if (authStatus !== 'authenticated') {
      openAuthModal();
      return;
    }
    window.print();
  };

  /**
   * Calculation blocked by a missing / wrong value: open the side (Already Paid / To be Paid)
   * that has the problem, then scroll to the first highlighted field and put the cursor there.
   * Works the same on desktop and mobile (scrollIntoView + focus).
   */
  const onInvalid = (errors: FieldErrors<ArrearFormData>) => {
    const sides = ['paid', 'toBePaid'] as const;
    const hasTopLevel = Object.keys(errors).some((k) => !(sides as readonly string[]).includes(k));
    const side = hasTopLevel ? null : errors.paid ? 'paid' : errors.toBePaid ? 'toBePaid' : null;

    // First error (path + message), skipping the DOM ref react-hook-form keeps on each error
    const firstError = (obj: any, path: string[] = []): { path: string[]; message: string } | null => {
      if (!obj || typeof obj !== 'object') return null;
      if (typeof obj.message === 'string' && obj.message) return { path, message: obj.message };
      for (const k of Object.keys(obj)) {
        if (k === 'ref' || k === 'types') continue;
        const found = firstError(obj[k], [...path, k]);
        if (found) return found;
      }
      return null;
    };
    // Fields above the salary tabs come first; otherwise the side that has the error
    const scope: Record<string, unknown> = side
      ? { [side]: errors[side] }
      : Object.fromEntries(Object.entries(errors).filter(([k]) => !(sides as readonly string[]).includes(k)));
    const first = firstError(scope);
    const fieldName = first?.path.length
      ? first.path[first.path.length - 1].replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
      : '';
    const sideLabel = side === 'paid' ? 'Already Paid' : side === 'toBePaid' ? 'To be Paid' : '';

    if (side) setSalaryTab(side);
    toast({
      variant: 'destructive',
      title: 'Please complete the highlighted field',
      description: [sideLabel, fieldName].filter(Boolean).join(' › ') + (first?.message ? `: ${first.message}` : ''),
    });

    // The tab content mounts after the switch, so look for the field a few times
    const focusFirstInvalid = (tries: number) => {
      const el = document.querySelector<HTMLElement>('#arrear-form [aria-invalid="true"]');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
        return;
      }
      if (tries > 0) {
        setTimeout(() => focusFirstInvalid(tries - 1), 80);
      } else if (side) {
        document.getElementById('salary-components-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    setTimeout(() => focusFirstInvalid(6), 50);
  };

  const onSubmit = (data: ArrearFormData) => {
    if (authStatus !== 'authenticated') {
      openAuthModal();
      return;
    }

    try {
      let currentPeriods = statement ? [...(statement.periods || [{ 
        id: crypto.randomUUID(), 
        formData: statement.employeeInfo as ArrearFormData, 
        rows: statement.rows, 
        totals: statement.totals 
      }])] : [];

      if (statement && currentPeriods.length > 0) {
        // Interval collision check: Verify data.fromDate and data.toDate do not overlap with any other period
        // (excluding the current period if we are editing/recalculating an existing one)
        const newStart = new Date(data.fromDate).getTime();
        const newEnd = new Date(data.toDate).getTime();

        for (let i = 0; i < currentPeriods.length; i++) {
          if (i === currentPeriodIndex) continue; // Skip itself when editing
          const pStart = new Date(currentPeriods[i].formData.fromDate).getTime();
          const pEnd = new Date(currentPeriods[i].formData.toDate).getTime();

          // Standard interval overlap condition: [newStart, newEnd] intersects [pStart, pEnd]
          if (newStart <= pEnd && newEnd >= pStart) {
            toast({
              variant: "destructive",
              title: "Overlapping Dates",
              description: `Selected date range (${format(new Date(data.fromDate), "dd/MM/yyyy")} to ${format(new Date(data.toDate), "dd/MM/yyyy")}) overlaps with Period ${i + 1} (${format(new Date(currentPeriods[i].formData.fromDate), "dd/MM/yyyy")} to ${format(new Date(currentPeriods[i].formData.toDate), "dd/MM/yyyy")}).`,
            });
            return;
          }
        }
      }

      const { rows, totals } = generatePeriodRows(data);

      const existingPeriodId = (currentPeriodIndex < currentPeriods.length && currentPeriods[currentPeriodIndex]?.id)
        ? currentPeriods[currentPeriodIndex].id
        : crypto.randomUUID();

      const newPeriod: FixationPeriod = {
        id: existingPeriodId,
        formData: data,
        rows,
        totals
      };

      if (statement) {
        if (currentPeriodIndex < currentPeriods.length) {
          currentPeriods[currentPeriodIndex] = newPeriod;
        } else {
          currentPeriods.push(newPeriod);
        }

        // Chronologically sort all periods by fromDate
        currentPeriods.sort((a, b) => new Date(a.formData.fromDate).getTime() - new Date(b.formData.fromDate).getTime());

        // Update currentPeriodIndex to point to the newly updated/added period in the sorted array
        const sortedIndex = currentPeriods.findIndex(p => p.id === newPeriod.id);
        if (sortedIndex !== -1) {
          setCurrentPeriodIndex(sortedIndex);
        }

        const combinedRows = currentPeriods.flatMap(p => p.rows);
        const combinedTotals = {
          drawn: { total: currentPeriods.reduce((acc, p) => acc + p.totals.drawn.total, 0) },
          due: { total: currentPeriods.reduce((acc, p) => acc + p.totals.due.total, 0) },
          difference: currentPeriods.reduce((acc, p) => acc + p.totals.difference, 0)
        };
        const updatedEmployeeInfo = {
          ...statement.employeeInfo,
          employeeId: data.employeeId,
          employeeName: data.employeeName,
          designation: data.designation,
          department: data.department,
          salaryRegisterNo: data.salaryRegisterNo,
          appointedAs: data.appointedAs,
          payFixationRef: data.payFixationRef,
          remark: data.remark,
          fromDate: currentPeriods[0].formData.fromDate,
          toDate: currentPeriods[currentPeriods.length - 1].formData.toDate
        };

        setStatement({ rows: combinedRows, totals: combinedTotals, employeeInfo: updatedEmployeeInfo, periods: currentPeriods });
      } else {
        const newStatement = { rows, totals, employeeInfo: data, periods: [newPeriod] };
        setStatement(newStatement);
      }
      
      setShowDiffToast({ show: true, diff: totals.difference });
      
      // Auto-hide popup after 7 seconds
      setTimeout(() => {
        setShowDiffToast(prev => ({ ...prev, show: false }));
      }, 7000);

      setTimeout(() => {
        document.getElementById("statement-section")?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

      // Reset form dirty state so the calculate button becomes inactive again
      // Use the values exactly as the inputs hold them (not the parsed data, where an
      // empty field became 0), so nothing shows as changed and Save works directly.
      form.reset(normalizeFormValues(form.getValues()));
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Calculation Failed",
        description: "An unexpected error occurred. Please check your inputs.",
      });
    }
  };

  const handleForceRecalculate = () => {
    if (authStatus !== 'authenticated') {
      openAuthModal();
      return;
    }

    try {
      const currentFormData = form.getValues();

      if (statement && statement.periods && statement.periods.length > 0) {
        let periodsToRecalc = [...statement.periods];
        if (currentPeriodIndex < periodsToRecalc.length) {
          periodsToRecalc[currentPeriodIndex] = {
            ...periodsToRecalc[currentPeriodIndex],
            formData: {
              ...periodsToRecalc[currentPeriodIndex].formData,
              ...currentFormData
            }
          };
        }

        const updatedPeriods: FixationPeriod[] = periodsToRecalc.map(period => {
          const { rows, totals } = generatePeriodRows(period.formData);
          return {
            ...period,
            rows,
            totals
          };
        });

        updatedPeriods.sort((a, b) => new Date(a.formData.fromDate).getTime() - new Date(b.formData.fromDate).getTime());

        const combinedRows = updatedPeriods.flatMap(p => p.rows);
        const combinedTotals = {
          drawn: { total: updatedPeriods.reduce((acc, p) => acc + p.totals.drawn.total, 0) },
          due: { total: updatedPeriods.reduce((acc, p) => acc + p.totals.due.total, 0) },
          difference: updatedPeriods.reduce((acc, p) => acc + p.totals.difference, 0)
        };

        const updatedEmployeeInfo = {
          ...statement.employeeInfo,
          employeeId: currentFormData.employeeId || statement.employeeInfo.employeeId,
          employeeName: currentFormData.employeeName || statement.employeeInfo.employeeName,
          designation: currentFormData.designation || statement.employeeInfo.designation,
          department: currentFormData.department || statement.employeeInfo.department,
          salaryRegisterNo: currentFormData.salaryRegisterNo || statement.employeeInfo.salaryRegisterNo,
          appointedAs: currentFormData.appointedAs ?? statement.employeeInfo.appointedAs,
          payFixationRef: currentFormData.payFixationRef || statement.employeeInfo.payFixationRef,
          remark: currentFormData.remark || statement.employeeInfo.remark,
          fromDate: updatedPeriods[0].formData.fromDate,
          toDate: updatedPeriods[updatedPeriods.length - 1].formData.toDate
        };

        setStatement({
          ...statement,
          rows: combinedRows,
          totals: combinedTotals,
          employeeInfo: updatedEmployeeInfo,
          periods: updatedPeriods
        });

        form.reset(normalizeFormValues(currentFormData));

        setShowDiffToast({ show: true, diff: combinedTotals.difference });
        setTimeout(() => {
          setShowDiffToast(prev => ({ ...prev, show: false }));
        }, 7000);

        toast({
          title: "Statement Recalculated",
          description: updatedPeriods.length > 1
            ? `All ${updatedPeriods.length} periods recalculated successfully with latest rules & rates.`
            : "Statement recalculated successfully with latest rules & rates.",
        });

        setTimeout(() => {
          document.getElementById("statement-section")?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        form.handleSubmit(onSubmit, onInvalid)();
      }
    } catch (error) {
      console.error("Recalculation error:", error);
      toast({
        variant: "destructive",
        title: "Recalculation Failed",
        description: "An unexpected error occurred during recalculation.",
      });
    }
  };

  const handleSaveOrUpdate = async () => {
    if (!statement || authStatus !== 'authenticated') {
      openAuthModal();
      return;
    }

    if (statement.periods && currentPeriodIndex >= statement.periods.length) {
      toast({
        variant: "destructive",
        title: "Calculation Required",
        description: "Please click 'Calculate & Append' to process the new period before saving."
      });
      return;
    }

    if (isCalcFieldDirty) {
      toast({
        variant: "destructive",
        title: "Uncalculated Changes",
        description: "You have changed calculation fields. Please click 'Recalculate Arrears' before saving."
      });
      return;
    }

    if (loadedStatementId) {
      await updateStatement();
    } else {
      await saveStatement();
    }
  }

  /** Uploads pay fixation pages waiting for this statement (after it is saved online). */
  const savePendingPayFixation = async (statementId: string, ownerId: string) => {
    const list = pendingPayFixRef.current;
    if (!list.length || !user) return;
    try {
      const n = await uploadPending(list, statementId, ownerId, user.email || '');
      releasePending(list);
      setPendingPayFix([]);
      setPayFixRefresh((k) => k + 1);
      toast({ title: `Pay fixation saved (${n} page${n > 1 ? 's' : ''})` });
    } catch (e: any) {
      console.error("Pay fixation save failed:", e);
      toast({
        variant: "destructive",
        title: "Pay fixation not saved",
        description: /permission/i.test(String(e?.code || e?.message || ''))
          ? "Database rules for pay fixation are not published yet (firestore.rules). The arrear itself is saved."
          : "The arrear is saved, but the pay fixation image could not be saved. Add it again from the Pay Fixation box.",
      });
    }
  };

  const saveStatement = async () => {
    if (!statement || !user) return;
    setIsLoading(true);

    const docId = crypto.randomUUID();
    const now = new Date().toISOString();

    const effectiveUserId = (isAdmin && assignedOwner?.uid) ? assignedOwner.uid : user.uid;
    const effectiveUserName = (isAdmin && assignedOwner?.displayName) ? assignedOwner.displayName : (user.displayName || undefined);
    const effectiveUserEmail = (isAdmin && assignedOwner?.email) ? assignedOwner.email : (user.email || undefined);

    const docToSave: SavedStatement = {
      ...statement,
      id: docId,
      savedAt: now,
      createdAt: now,
      lastAccessedAt: now,
      userId: effectiveUserId,
      userName: effectiveUserName,
      userEmail: effectiveUserEmail,
    };

    const localStatements = getLocalStatements();
    saveLocalStatements([...localStatements, { ...docToSave, isLocal: true }]);
    setSavedStatements(prev => [...prev, { ...docToSave, isLocal: true }].sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()));

    if (isOnline && dbConfigured && db) {
      try {
        await setDoc(doc(db, FIRESTORE_STATEMENTS_COLLECTION, docId), sanitizeForFirebase(docToSave));
        await savePendingPayFixation(docId, effectiveUserId);

        const updatedLocalStatements = getLocalStatements().map(s => s.id === docId ? { ...s, isLocal: false } : s);
        saveLocalStatements(updatedLocalStatements);
        setSavedStatements(prev => prev.map(s => s.id === docId ? { ...s, isLocal: false } : s));

        setLoadedStatementId(docId);
        toast({
          title: "Arrear Saved",
          description: "The statement has been saved to your account.",
        });
} catch (error) {
        console.error("Failed to save statement to Firestore:", error);
        toast({
          title: "Saved Locally",
          description: "The statement has been saved to your browser. It will sync to your account when online.",
        });
      }
    } else {
      setLoadedStatementId(docId);
      toast({
        title: "Saved Locally",
        description: "The statement has been saved to your browser. It will sync to your account when online.",
      });
    }

    setIsLoading(false);
  };

  const handlePrepareNextPeriod = () => {
    if (!statement || !statement.employeeInfo.toDate) return;
    
    let currentPeriods = statement.periods || [{ 
      id: crypto.randomUUID(), 
      formData: statement.employeeInfo as ArrearFormData, 
      rows: statement.rows, 
      totals: statement.totals 
    }];

    const nextIndex = currentPeriods.length;
    setCurrentPeriodIndex(nextIndex);

    // Set new fromDate to the day after the last period's toDate
    const lastPeriodToDate = currentPeriods[currentPeriods.length - 1].formData.toDate;
    const nextStartDate = addDays(new Date(lastPeriodToDate), 1);
    
    // Clear the form but retain top level non-period specific data if possible, or just reset and set specific fields
    // We can use form.reset with a partial payload to keep employee details
    const currentData = form.getValues();
    form.reset(normalizeFormValues({
      ...currentData,
      fromDate: nextStartDate,
      toDate: null as any,
      remark: "",
      paid: {
        ...currentData.paid,
        basicPay: '' as any,
        payLevel: '',
        incrementMonth: '',
        incrementDate: null,
        refixedBasicPay: '' as any,
        refixedBasicPayDate: null,
      },
      toBePaid: {
        ...currentData.toBePaid,
        basicPay: '' as any,
        payLevel: '',
        incrementMonth: '',
        incrementDate: null,
        refixedBasicPay: '' as any,
        refixedBasicPayDate: null,
      }
    }));
    setSalaryTab('paid');
    
    toast({
      title: "Add New Period",
      description: `Please enter the details for Period ${nextIndex + 1} and click Calculate.`,
    });
    
    // Scroll to form top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadPeriodIntoForm = (index: number) => {
    if (!statement || !statement.periods || index < 0 || index >= statement.periods.length) return;
    
    if (isCalcFieldDirty) {
      toast({
        variant: "destructive",
        title: "Uncalculated Changes",
        description: "You have changed calculation fields. Please click 'Recalculate Arrears' before navigating to another period."
      });
      return;
    }

    const currentData = form.getValues();
    let updatedPeriods = [...statement.periods];
    if (updatedPeriods[currentPeriodIndex]) {
      updatedPeriods[currentPeriodIndex] = {
        ...updatedPeriods[currentPeriodIndex],
        formData: {
          ...updatedPeriods[currentPeriodIndex].formData,
          remark: currentData.remark,
          payFixationRef: currentData.payFixationRef,
        }
      };
      setStatement({ ...statement, periods: updatedPeriods });
    }

    setCurrentPeriodIndex(index);
    const newFormData = {
      ...updatedPeriods[index].formData,
      remark: updatedPeriods[index].formData.remark || "",
      payFixationRef: updatedPeriods[index].formData.payFixationRef || ""
    };
    form.reset(normalizeFormValues(newFormData));

    setTimeout(() => {
      ['paid', 'toBePaid'].forEach(type => {
        const typeKey = type as 'paid' | 'toBePaid';
        const cpc = newFormData[typeKey]?.cpc;
        const payLevel = newFormData[typeKey]?.payLevel;
        const basicPay = newFormData[typeKey]?.basicPay;
        if (cpc === "7th" && payLevel && basicPay) {
          let levelData = cpcData['7th'].payLevels.find(l => l.level === payLevel);
          if (!levelData) {
             levelData = cpcData['7th'].payLevels.find(l => l.level.includes('/') && l.level.split('/').includes(payLevel));
          }
          if (levelData) {
            if (!levelData.values.includes(Number(basicPay))) {
              form.setError(`${type}.basicPay` as any, { type: "manual", message: "Invalid basic pay for selected level." });
            }
          }
        }
      });
    }, 0);

    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast({
      title: `Loaded Period ${index + 1}`,
      description: "You can now view or edit this period's configuration.",
    });
  };

  const handleDeletePeriod = (indexToDelete: number) => {
    if (!statement || !statement.periods || statement.periods.length <= 1) return;
    const remainingPeriods = statement.periods.filter((_, idx) => idx !== indexToDelete);
    remainingPeriods.sort((a, b) => new Date(a.formData.fromDate).getTime() - new Date(b.formData.fromDate).getTime());
    const combinedRows = remainingPeriods.flatMap(p => p.rows);
    const combinedTotals = {
      drawn: { total: remainingPeriods.reduce((acc, p) => acc + p.totals.drawn.total, 0) },
      due: { total: remainingPeriods.reduce((acc, p) => acc + p.totals.due.total, 0) },
      difference: remainingPeriods.reduce((acc, p) => acc + p.totals.difference, 0)
    };
    const updatedEmployeeInfo = {
      ...statement.employeeInfo,
      fromDate: remainingPeriods[0].formData.fromDate,
      toDate: remainingPeriods[remainingPeriods.length - 1].formData.toDate,
    };
    const newIdx = Math.min(indexToDelete, remainingPeriods.length - 1);
    setStatement({
      ...statement,
      rows: combinedRows,
      totals: combinedTotals,
      employeeInfo: updatedEmployeeInfo,
      periods: remainingPeriods
    });
    setCurrentPeriodIndex(newIdx);
    form.reset(normalizeFormValues(remainingPeriods[newIdx].formData));
    toast({
      title: "Period Deleted",
      description: `Period ${indexToDelete + 1} was removed from the arrear statement.`,
    });
  };

  const updateStatement = async () => {
    if (!loadedStatementId || !user || !statement) return;
    setIsLoading(true);

    const formData = form.getValues();

    const updatedEmployeeInfo = {
      ...statement.employeeInfo,
      employeeId: formData.employeeId,
      employeeName: formData.employeeName,
      designation: formData.designation,
      department: formData.department,
      salaryRegisterNo: formData.salaryRegisterNo,
      appointedAs: formData.appointedAs,
      payFixationRef: formData.payFixationRef,
      remark: formData.remark,
    };

    let updatedPeriods = statement.periods ? [...statement.periods] : [];
    if (updatedPeriods[currentPeriodIndex]) {
      updatedPeriods[currentPeriodIndex] = {
        ...updatedPeriods[currentPeriodIndex],
        formData: {
          ...updatedPeriods[currentPeriodIndex].formData,
          employeeId: formData.employeeId,
          employeeName: formData.employeeName,
          designation: formData.designation,
          department: formData.department,
          salaryRegisterNo: formData.salaryRegisterNo,
          appointedAs: formData.appointedAs,
          payFixationRef: formData.payFixationRef,
          remark: formData.remark,
        }
      };
    }

    const statementToSave = {
      ...statement,
      employeeInfo: updatedEmployeeInfo,
      periods: updatedPeriods
    };

    setStatement(statementToSave);

    const existingUserId = (statementToSave as any).userId || (statement as any)?.userId;
    const existingUserName = (statementToSave as any).userName || (statement as any)?.userName;
    const existingUserEmail = (statementToSave as any).userEmail || (statement as any)?.userEmail;

    const effectiveUserId = isAdmin
      ? (assignedOwner?.uid || existingUserId || user.uid)
      : user.uid;
    const effectiveUserName = isAdmin
      ? (assignedOwner?.displayName || existingUserName || user.displayName || undefined)
      : (user.displayName || undefined);
    const effectiveUserEmail = isAdmin
      ? (assignedOwner?.email || existingUserEmail || user.email || undefined)
      : (user.email || undefined);

    // Keep the first-save date (used by Arrear Summaries' date range). Old statements
    // have no createdAt, so their previous save date is the best available.
    const previousCopy = savedStatements.find(s => s.id === loadedStatementId);
    const createdAt = previousCopy?.createdAt || (statement as any)?.createdAt || previousCopy?.savedAt || new Date().toISOString();

    const docToUpdate: Omit<SavedStatement, 'isLocal'> = {
      ...statementToSave,
      id: loadedStatementId,
      savedAt: new Date().toISOString(),
      createdAt,
      lastAccessedAt: new Date().toISOString(),
      userId: effectiveUserId,
      userName: effectiveUserName,
      userEmail: effectiveUserEmail,
    };

    const localStatements = getLocalStatements();
    const updatedLocalStatements = localStatements.map(s =>
      s.id === loadedStatementId ? { ...docToUpdate, isLocal: s.isLocal ?? true } : s
    );
    saveLocalStatements(updatedLocalStatements);
    setSavedStatements(updatedLocalStatements.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()));

    if (isOnline && dbConfigured && db) {
      try {
        const docRef = doc(db, FIRESTORE_STATEMENTS_COLLECTION, loadedStatementId);
        await updateDoc(docRef, sanitizeForFirebase(docToUpdate));
        await savePendingPayFixation(loadedStatementId, effectiveUserId);

        const finalLocalStatements = getLocalStatements().map(s =>
          s.id === loadedStatementId ? { ...s, isLocal: false } : s
        );
        saveLocalStatements(finalLocalStatements);
        setSavedStatements(finalLocalStatements.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()));

        toast({
          title: "Arrear Updated",
          description: "Your changes have been saved to your account.",
        });
      } catch (error) {
        console.error("Failed to update statement in Firestore:", error);
        toast({
          title: "Updated Locally",
          description: "Changes saved to your browser. Will sync when online.",
        });
      }
    } else {
      toast({
        title: "Updated Locally",
        description: "Changes saved to your browser. Will sync when online.",
      });
    }

    setIsLoading(false);
  };

  const handleReassignStatement = async (statementId: string, newOwner: { uid: string; displayName: string; email: string }) => {
    if (!isAdmin || !db || !dbConfigured) return;
    setIsReassigning(true);
    try {
      const docRef = doc(db!, FIRESTORE_STATEMENTS_COLLECTION, statementId);
      await updateDoc(docRef, {
        userId: newOwner.uid,
        userName: newOwner.displayName || undefined,
        userEmail: newOwner.email || undefined,
        lastAccessedAt: serverTimestamp(),
      });
      // its pay fixation pages move to the new owner too
      await reassignPayFixations(statementId, newOwner.uid).catch((e) => console.error("Pay fixation reassign failed:", e));

      setSavedStatements(prev => prev.map(s => s.id === statementId ? {
        ...s,
        userId: newOwner.uid,
        userName: newOwner.displayName,
        userEmail: newOwner.email,
      } : s));

      const updatedLocalStatements = getLocalStatements().map(s => s.id === statementId ? {
        ...s,
        userId: newOwner.uid,
        userName: newOwner.displayName,
        userEmail: newOwner.email,
      } : s);
      saveLocalStatements(updatedLocalStatements);

      if (loadedStatementId === statementId) {
        setAssignedOwner(newOwner);
        setStatement(prev => prev ? {
          ...prev,
          userId: newOwner.uid,
          userName: newOwner.displayName,
          userEmail: newOwner.email,
        } : null);
      }

      toast({
        title: "Owner Reassigned",
        description: `Statement successfully assigned to ${newOwner.displayName} (${newOwner.email}).`,
      });
      setReassignStmt(null);
    } catch (err) {
      console.error("Failed to reassign statement owner:", err);
      toast({
        variant: "destructive",
        title: "Reassignment Failed",
        description: "Could not reassign statement. Please try again.",
      });
    } finally {
      setIsReassigning(false);
    }
  };

  const handleCopy = () => {
    if (!statement) return;

    if (authStatus !== 'authenticated') {
      openAuthModal();
      return;
    }


    form.setValue("employeeId", "");
    form.setValue("employeeName", "");


    setLoadedStatementId(null);


    setStatement(prev => prev ? {
      ...prev,
      employeeInfo: {
        ...prev.employeeInfo,
        employeeId: "",
        employeeName: "",
      }
    } : null);

    toast({
      title: "Arrear Copied",
      description: "Statement data copied. Enter new employee details and save as a new arrear.",
    });

    document.getElementById("employee-details-card")?.scrollIntoView({ behavior: 'smooth' });
  }

  // Saved statements matching the search box, in the order shown in the Load dialog
  const getFilteredSavedStatements = (): SavedStatement[] => {
    let result = [...savedStatements];
    if (searchQuery.trim() !== '') {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(s =>
        (s.employeeInfo?.employeeName || '').toLowerCase().includes(q) ||
        (s.employeeInfo?.employeeId || '').toLowerCase().includes(q)
      );
    }
    if (sortDirection) {
      result.sort((a, b) => {
        const nameA = (a.employeeInfo?.employeeName || '').toLowerCase();
        const nameB = (b.employeeInfo?.employeeName || '').toLowerCase();
        if (nameA < nameB) return sortDirection === 'asc' ? -1 : 1;
        if (nameA > nameB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  };

  React.useEffect(() => {
    const id = pendingOpenIdRef.current;
    if (!id || isLoading || authStatus !== 'authenticated') return;
    const target = savedStatements.find(s => s.id === id);
    if (!target && savedStatements.length === 0) return; // still loading
    pendingOpenIdRef.current = null;
    window.history.replaceState(null, '', window.location.pathname);
    if (target) loadStatement(target);
    else toast({ variant: "destructive", title: "Statement not found", description: "It may have been deleted or belongs to another user." });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedStatements, isLoading, authStatus]);

  const loadStatement = async (statementToLoad: SavedStatement) => {
    const { employeeInfo, ...restOfStatement } = statementToLoad;

    const fullyProcessedInfo = processFirestoreDataRecursive(employeeInfo);
    clearPendingPayFix();
    const fullyProcessedRest = processFirestoreDataRecursive(restOfStatement);

    let periodsToLoad = fullyProcessedRest.periods;
    if (!periodsToLoad || periodsToLoad.length === 0) {
      periodsToLoad = [{
        id: fullyProcessedRest.id || crypto.randomUUID(),
        formData: fullyProcessedInfo as ArrearFormData,
        rows: fullyProcessedRest.rows,
        totals: fullyProcessedRest.totals
      }];
    }

    const firstPeriodData = periodsToLoad[0].formData;
    
    const formDataToReset = {
      ...firstPeriodData,
      employeeId: fullyProcessedInfo.employeeId || "",
      employeeName: fullyProcessedInfo.employeeName || "",
      designation: fullyProcessedInfo.designation || "",
      department: fullyProcessedInfo.department || "",
      appointedAs: fullyProcessedInfo.appointedAs || firstPeriodData?.appointedAs || "",
    }

    form.reset(normalizeFormValues(formDataToReset));
    setSalaryTab('paid');

    setTimeout(() => {
      if (formDataToReset.paid?.payLevel) form.setValue('paid.payLevel', formDataToReset.paid.payLevel);
      if (formDataToReset.toBePaid?.payLevel) form.setValue('toBePaid.payLevel', formDataToReset.toBePaid.payLevel);

      ['paid', 'toBePaid'].forEach(type => {
        const typeKey = type as 'paid' | 'toBePaid';
        const cpc = formDataToReset[typeKey]?.cpc;
        const payLevel = formDataToReset[typeKey]?.payLevel;
        const basicPay = formDataToReset[typeKey]?.basicPay;
        if (cpc === "7th" && payLevel && basicPay) {
          let levelData = cpcData['7th'].payLevels.find(l => l.level === payLevel);
          if (!levelData) {
             levelData = cpcData['7th'].payLevels.find(l => l.level.includes('/') && l.level.split('/').includes(payLevel));
          }
          if (levelData) {
            if (!levelData.values.includes(Number(basicPay))) {
              form.setError(`${type}.basicPay` as any, { type: "manual", message: "Invalid basic pay for selected level." });
            }
          }
        }
      });
    }, 0);

    setStatement({
      ...fullyProcessedRest,
      employeeInfo: fullyProcessedInfo,
      periods: periodsToLoad,
      userId: statementToLoad.userId,
      userName: statementToLoad.userName,
      userEmail: statementToLoad.userEmail,
    });

    if (statementToLoad.userId) {
      setAssignedOwner({
        uid: statementToLoad.userId,
        displayName: statementToLoad.userName || "User",
        email: statementToLoad.userEmail || "",
      });
    } else {
      setAssignedOwner(null);
    }
    
    setCurrentPeriodIndex(0);
    setLoadedStatementId(statementToLoad.id);

    if (isOnline && dbConfigured && db) {
      try {
        const docRef = doc(db, FIRESTORE_STATEMENTS_COLLECTION, statementToLoad.id);
        await updateDoc(docRef, { lastAccessedAt: serverTimestamp() });
        const localStmts = getLocalStatements().map(s => s.id === statementToLoad.id ? { ...s, lastAccessedAt: new Date().toISOString() } : s);
        saveLocalStatements(localStmts);
      } catch (error) {
        console.error("Failed to update last accessed time:", error);
      }
    }

    setLoadDialogOpen(false);
    toast({
      title: "Statement Loaded",
      description: `Loaded arrear for ${statementToLoad.employeeInfo.employeeName}.`
    });
    setTimeout(() => {
      document.getElementById("statement-section")?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }

  // Sets "Appointed / Promoted as" on a saved statement from the Load list (no need to load it).
  // The browser copy is updated first; the cloud copy when the statement is saved online.
  const saveAppointedAs = async (s: SavedStatement, value: string) => {
    const appointedAs = value.trim();
    const withValue = (x: SavedStatement): SavedStatement => ({
      ...x,
      employeeInfo: { ...x.employeeInfo, appointedAs },
      ...(x.periods ? { periods: x.periods.map((p) => ({ ...p, formData: { ...p.formData, appointedAs } })) } : {}),
    });
    saveLocalStatements(getLocalStatements().map((x) => (x.id === s.id ? withValue(x) : x)));
    setSavedStatements((prev) => prev.map((x) => (x.id === s.id ? withValue(x) : x)));
    if (loadedStatementId === s.id) {
      form.setValue("appointedAs", appointedAs);
      setStatement((prev) => (prev ? { ...prev, employeeInfo: { ...prev.employeeInfo, appointedAs } } : prev));
    }

    if (!s.isLocal && isOnline && dbConfigured && db && authStatus === 'authenticated') {
      try {
        const { id: _id, isLocal: _isLocal, ...rest } = withValue(s);
        await updateDoc(doc(db, FIRESTORE_STATEMENTS_COLLECTION, s.id), sanitizeForFirebase(rest));
        toast({
          title: appointedAs ? "Saved" : "Cleared",
          description: appointedAs ? `Appointed / Promoted as: ${appointedAs}` : "Appointed / Promoted as removed.",
        });
      } catch (error) {
        console.error("Failed to save appointed value:", error);
        toast({
          variant: "destructive",
          title: "Not saved to database",
          description: "Saved in this browser only. Save again when the connection is back.",
        });
      }
    } else {
      toast({
        title: "Saved in this browser",
        description: "Connect and try again to update the cloud copy of this statement.",
      });
    }
  };

  const deleteStatement = async (id: string, isLocal: boolean | undefined) => {
    setIsDeletingStatement(true);
    setIsLoading(true);
    try {
      const localStatements = getLocalStatements();
      saveLocalStatements(localStatements.filter(s => s.id !== id));
      setSavedStatements(prev => prev.filter(s => s.id !== id));

      if (isOnline && dbConfigured && db && !isLocal) {
        try {
          // remove its saved pay fixation pages first (no orphan images)
          if (user?.uid) await deleteAllPayFixations(id, user.uid, isAdmin).catch((e) => console.error("Pay fixation delete failed:", e));
          await deleteDoc(doc(db!, FIRESTORE_STATEMENTS_COLLECTION, id));
          toast({
            title: "Arrear Deleted",
            description: "The statement has been removed from the database and local storage.",
          });
        } catch (error) {
          console.error("Failed to delete statement from Firestore:", error);
          toast({
            variant: "destructive",
            title: "Delete Failed",
            description: "Could not delete from database, but removed locally.",
          });
        }
      } else {
        toast({
          title: "Arrear Deleted",
          description: "The saved arrear statement has been removed from local storage.",
        });
      }

      if (loadedStatementId === id) {
        setLoadedStatementId(null);
        setStatement(null);
        form.reset(buildEmptyFormValues());
      }

      await fetchSavedStatements();
    } finally {
      setIsLoading(false);
      setIsDeletingStatement(false);
      setStatementToDelete(null);
    }
  };

  const handleClearForm = () => {
    form.reset(buildEmptyFormValues());
    form.clearErrors();
    setStatement(null);
    setLoadedStatementId(null);
    setAssignedOwner(null);
    setCurrentPeriodIndex(0);
    setSalaryTab('paid');
    setAiScannedData(null);
    setScannedProformaDetails(null);
    setScannedImageBase64(null);
    clearPendingPayFix();
    setAuditResult(null);
    setBasicPayWarning(null);
    setShowDiffToast({ show: false, diff: 0 });
    toast({ title: "Form Cleared", description: "All fields have been reset." });
  };

  const handleScanClick = () => {
    fileInputRef.current?.click();
  };

  // Photo picked from camera/gallery: first open "Adjust Scan" (edge detection,
  // straighten & crop), then send the cleaned page for AI extraction.
  const [scanFile, setScanFile] = React.useState<File | null>(null);
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      processProformaFile(file);
      return;
    }
    setScanFile(file);
  };

  const processProformaFile = async (file: File) => {
    setIsScanning(true);
    toast({
      title: "Scanning Document",
      description: "Extracting data using AI, please wait...",
    });

    try {
      const compressedFile = await compressImage(file);
      // keep this page so it can be saved with the statement (replaces an earlier scan)
      if (file.type.startsWith('image/')) {
        makePending(file, 'scan')
          .then((p) => {
            const prev = pendingPayFixRef.current;
            releasePending(prev.filter((x) => x.source === 'scan'));
            setPendingPayFix([...prev.filter((x) => x.source !== 'scan'), p]);
          })
          .catch((e) => console.warn("Pay fixation image not kept:", e));
      }
      
      const formData = new FormData();
      formData.append("file", compressedFile);

      const response = await fetch("/api/extract-proforma", {
        method: "POST",
        headers: await getAuthHeaders(),
        body: formData,
      });

      if (response.status === 401) {
        openAuthModal();
        throw new Error("Please sign in to scan documents with AI.");
      }
      if (!response.ok) {
        let errMsg = "Failed to process document";
        try {
          const errData = await response.json();
          if (errData?.error) errMsg = errData.error;
        } catch {
          // ignore parsing error
        }
        throw new Error(errMsg);
      }

      const data = await response.json();
      
      // Calculate toDate based on fromDate just like the AI extraction logic
      const today = new Date();
      const lastDayOfPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      
      const preparedData = {
        employeeName: data.employeeName || '',
        employeeId: data.employeeId || '',
        designation: data.designation || '',
        department: data.department || '',
        appointedAs: data.appointedAs || '',
        fromDate: data.fromDate || '',
        toDate: lastDayOfPrevMonth,
        payFixationRef: data.payFixationRef || '',
        paid: data.paid ? { ...data.paid } : {},
        toBePaid: data.toBePaid ? { ...data.toBePaid } : {},
      };

      setAiScannedData(preparedData);
      setIsAiModalOpen(true);
      
    } catch (error: any) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Scan Failed",
        description: error?.message || "Could not extract data from the image.",
      });
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAiModalConfirm = (confirmedData: any) => {
    // Fill the form with confirmed data
    if (confirmedData.employeeName) form.setValue("employeeName", confirmedData.employeeName);
    if (confirmedData.employeeId) form.setValue("employeeId", confirmedData.employeeId);
    if (confirmedData.designation) form.setValue("designation", confirmedData.designation);
    if (confirmedData.department) form.setValue("department", confirmedData.department);
    form.setValue("appointedAs", confirmedData.appointedAs || "");
    
    if (confirmedData.fromDate) form.setValue("fromDate", parseLocalYmd(confirmedData.fromDate) as any);
    if (confirmedData.toDate) form.setValue("toDate", (confirmedData.toDate instanceof Date ? confirmedData.toDate : parseLocalYmd(confirmedData.toDate)) as any);
    if (confirmedData.payFixationRef) form.setValue("payFixationRef", confirmedData.payFixationRef);
    
    if (confirmedData.paid) {
      if (confirmedData.paid.cpc) form.setValue("paid.cpc", confirmedData.paid.cpc);
      if (confirmedData.paid.basicPay) form.setValue("paid.basicPay", confirmedData.paid.basicPay);
      if (confirmedData.paid.payLevel) form.setValue("paid.payLevel", confirmedData.paid.payLevel);
      // Re-fixation: always overwrite, so values from a previously loaded statement or
      // scan do not stay behind when this document has no Section 12(a).
      const paidRefixDate = parseLocalYmd(confirmedData.paid.refixedBasicPayDate);
      const paidRefix = Number(confirmedData.paid.refixedBasicPay) || 0;
      form.setValue("paid.refixedBasicPay", (paidRefix > 0 && paidRefixDate ? paidRefix : '') as any);
      form.setValue("paid.refixedBasicPayDate", (paidRefix > 0 && paidRefixDate ? paidRefixDate : null) as any);
      if (confirmedData.paid.incrementMonth) form.setValue("paid.incrementMonth", confirmedData.paid.incrementMonth);
    }
    
    if (confirmedData.toBePaid) {
      if (confirmedData.toBePaid.cpc) form.setValue("toBePaid.cpc", confirmedData.toBePaid.cpc);
      if (confirmedData.toBePaid.basicPay) form.setValue("toBePaid.basicPay", confirmedData.toBePaid.basicPay);
      if (confirmedData.toBePaid.payLevel) form.setValue("toBePaid.payLevel", confirmedData.toBePaid.payLevel);
      // Re-fixation: always overwrite, so values from a previously loaded statement or
      // scan do not stay behind when this document has no Section 12(a).
      const toBePaidRefixDate = parseLocalYmd(confirmedData.toBePaid.refixedBasicPayDate);
      const toBePaidRefix = Number(confirmedData.toBePaid.refixedBasicPay) || 0;
      form.setValue("toBePaid.refixedBasicPay", (toBePaidRefix > 0 && toBePaidRefixDate ? toBePaidRefix : '') as any);
      form.setValue("toBePaid.refixedBasicPayDate", (toBePaidRefix > 0 && toBePaidRefixDate ? toBePaidRefixDate : null) as any);
      if (confirmedData.toBePaid.incrementMonth) form.setValue("toBePaid.incrementMonth", confirmedData.toBePaid.incrementMonth);
    }

    setIsAiModalOpen(false);
    
    toast({
      title: "Data Applied",
      description: "Form has been auto-filled with verified data. Calculating arrears...",
    });

    // Automatically trigger form submission (calculation)
    setTimeout(() => {
      form.handleSubmit(onSubmit, onInvalid)();
    }, 100);
  };

  const handleStartAiAudit = async () => {
    if (!statement || !statement.rows || statement.rows.length === 0) {
      toast({
        variant: "destructive",
        title: "No Statement Available",
        description: "Please calculate an arrear statement before requesting an AI audit.",
      });
      return;
    }

    // Check if statement already has verified audit result
    if ((statement as any).aiAuditResult) {
      setAuditResult((statement as any).aiAuditResult);
      setIsAuditReportOpen(true);
      return;
    }

    if (authStatus !== 'authenticated' || !user) {
      toast({
        title: "Please Sign In",
        description: "Sign in to use AI statement verification.",
      });
      openAuthModal();
      return;
    }

    if (!hasCredits() && !isUnlimited()) {
      setIsPricingModalOpen(true);
      return;
    }

    setIsAuditing(true);
    setIsAuditReportOpen(true);
    try {
      const response = await fetch("/api/ai-audit-statement", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          employeeInfo: statement.employeeInfo,
          rows: statement.rows,
          totals: statement.totals,
          cpc: statement.employeeInfo?.paid?.cpc || "7th",
          periods: statement.periods,
        }),
      });

      if (response.status === 401) {
        setIsAuditReportOpen(false);
        openAuthModal();
        throw new Error("Please sign in to use AI verification.");
      }
      if (response.status === 402) {
        setIsAuditReportOpen(false);
        setIsPricingModalOpen(true);
        throw new Error("No AI audit credits left. Please purchase a plan.");
      }
      if (!response.ok) {
        throw new Error("AI Audit verification failed.");
      }

      const auditData: AIAuditResult = await response.json();
      setAuditResult(auditData);

      setStatement((prev: any) => ({
        ...prev,
        aiAuditResult: auditData,
      }));

      toast({
        title: "AI Audit Complete! ✅",
        description: `Verified with accuracy score of ${auditData.score}%.`,
      });
    } catch (err: any) {
      console.error("AI Audit error:", err);
      toast({
        variant: "destructive",
        title: "AI Audit Encountered an Issue",
        description: err.message || "Failed to complete AI verification.",
      });
    } finally {
      setIsAuditing(false);
    }
  };

  const handleRowEdit = (
    rowIndex: number,
    type: 'drawn' | 'due',
    field: 'basic' | 'da' | 'hra' | 'ta' | 'npa' | 'other',
    value: number
  ) => {
    if (!statement) return;

    const updatedRows = [...statement.rows];
    const row = { ...updatedRows[rowIndex] };
    if (field === 'basic') {
      row[type] = { ...row[type], [field]: value, basicDisplay: String(value) };
    } else {
      row[type] = { ...row[type], [field]: value };
    }

    // Recalculate row totals
    row[type].total = row[type].basic + row[type].da + row[type].hra + row[type].ta + row[type].npa + row[type].other;
    row.difference = row.due.total - row.drawn.total;

    updatedRows[rowIndex] = row;

    // Recalculate statement totals
    const newTotals = {
      drawn: { basic: 0, da: 0, hra: 0, ta: 0, npa: 0, other: 0, total: 0 },
      due: { basic: 0, da: 0, hra: 0, ta: 0, npa: 0, other: 0, total: 0 },
      difference: 0
    };

    updatedRows.forEach(r => {
      ['drawn', 'due'].forEach(t => {
        const cat = t as 'drawn' | 'due';
        newTotals[cat].basic += r[cat].basic;
        newTotals[cat].da += r[cat].da;
        newTotals[cat].hra += r[cat].hra;
        newTotals[cat].ta += r[cat].ta;
        newTotals[cat].npa += r[cat].npa;
        newTotals[cat].other += r[cat].other;
        newTotals[cat].total += r[cat].total;
      });
      newTotals.difference += r.difference;
    });

    setStatement({ ...statement, rows: updatedRows, totals: newTotals });
  };

  const handleBasicEdit = (
    rowIndex: number,
    type: 'drawn' | 'due',
    valueStr: string
  ) => {
    if (!statement) return;

    const updatedRows = [...statement.rows];
    const row = { ...updatedRows[rowIndex] };

    let numericValue = 0;
    let dpVal = row[type].dp;

    if (valueStr.includes('+')) {
      const parts = valueStr.split('+').map(p => parseFloat(p.trim()) || 0);
      numericValue = Math.round(parts.reduce((a, b) => a + b, 0));
      if (parts.length > 1) {
        dpVal = Math.round(parts[1]);
      }
    } else {
      numericValue = Math.round(parseFloat(valueStr) || 0);
    }

    row[type] = {
      ...row[type],
      basic: numericValue,
      basicDisplay: valueStr,
      dp: dpVal,
    };

    // Recalculate row totals
    row[type].total = row[type].basic + row[type].da + row[type].hra + row[type].ta + row[type].npa + row[type].other;
    row.difference = row.due.total - row.drawn.total;

    updatedRows[rowIndex] = row;

    // Recalculate statement totals
    const newTotals = {
      drawn: { basic: 0, da: 0, hra: 0, ta: 0, npa: 0, other: 0, total: 0 },
      due: { basic: 0, da: 0, hra: 0, ta: 0, npa: 0, other: 0, total: 0 },
      difference: 0
    };

    updatedRows.forEach(r => {
      ['drawn', 'due'].forEach(t => {
        const cat = t as 'drawn' | 'due';
        newTotals[cat].basic += r[cat].basic;
        newTotals[cat].da += r[cat].da;
        newTotals[cat].hra += r[cat].hra;
        newTotals[cat].ta += r[cat].ta;
        newTotals[cat].npa += r[cat].npa;
        newTotals[cat].other += r[cat].other;
        newTotals[cat].total += r[cat].total;
      });
      newTotals.difference += r.difference;
    });

    setStatement({ ...statement, rows: updatedRows, totals: newTotals });
  };



  const renderSalaryFields = (type: "paid" | "toBePaid") => {
    const cpc = form.watch(`${type}.cpc`);
    const incrementMonth = form.watch(`${type}.incrementMonth`);
    const isFixedBasicApplicable = form.watch(`${type}.fixedBasicPayApplicable`);
    const isDAApplicable = form.watch(`${type}.daApplicable`);
    const isTAApplicable = form.watch(`${type}.taApplicable`);
    const otherAllowanceAmount = form.watch(`${type}.otherAllowance`);

    const selectedIncrementMonth = incrementMonth ? parseInt(incrementMonth, 10) : undefined;
    const calendarProps = selectedIncrementMonth ? {
      disabled: (date: Date) => date.getMonth() + 1 !== selectedIncrementMonth || date.getFullYear() < 1990
    } : {};

    const payLevels = getPayLevels(cpc);

    return (
      <div className="space-y-4">
        {type === "paid" ? (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-amber-500/10 border border-amber-300/80 dark:border-amber-700/50 text-amber-900 dark:text-amber-200 text-xs font-semibold">
            <History className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Configuring: <strong>Already Paid (Existing / Pre-revised)</strong> Salary Structure</span>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-300/80 dark:border-emerald-700/50 text-emerald-900 dark:text-emerald-200 text-xs font-semibold">
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Configuring: <strong>To be Paid (Upgraded / Revised Due)</strong> Salary Structure</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField control={form.control} name={`${type}.cpc`} render={({ field }) => (
                <FormItem>
                  <FormLabel>CPC</FormLabel>
                  <Select onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue(`${type}.payLevel`, '' as any);
                  }} value={field.value ?? ''}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select CPC" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="5th">5th CPC (Upto 31.12.2005)</SelectItem>
                      <SelectItem value="6th">6th CPC (01.01.2006 - 31.12.2015)</SelectItem>
                      <SelectItem value="7th">7th CPC (w.e.f. 01.01.2016)</SelectItem>
                    </SelectContent>
                  </Select>
                  {field.value === "5th" && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                      5th CPC provision: Applicable upto 31.12.2005 (1.1.2006 se 6th CPC)
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name={`${type}.payLevel`} render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Pay Level</FormLabel>
                  <Select onValueChange={(val) => {
                    field.onChange(val);
                    form.clearErrors(`${type}.payLevel`);
                    form.clearErrors(`${type}.basicPay`);
                  }} value={field.value ?? ''} disabled={!cpc}>
                    <FormControl><SelectTrigger className={fieldState.error ? "border-red-500 focus-visible:ring-red-500" : ""}><SelectValue placeholder={cpc ? "Select a level" : "Select CPC first"} /></SelectTrigger></FormControl>
                    <SelectContent>
                      {payLevels.map(level => <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name={`${type}.basicPay`} render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Basic Pay</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    placeholder="e.g., 50000" 
                    {...field} 
                    className={fieldState.error ? "border-red-500 focus-visible:ring-red-500" : ""}
                    onBlur={(e) => {
                      field.onBlur();
                      const basicPay = Number(e.target.value);
                      if (!basicPay || isNaN(basicPay)) {
                        form.clearErrors(`${type}.basicPay`);
                        form.clearErrors(`${type}.payLevel`);
                        return;
                      }
                      const cpc = form.getValues(`${type}.cpc`);
                      const payLevel = form.getValues(`${type}.payLevel`);
                      if (cpc === "7th" && payLevel) {
                        let levelData = cpcData['7th'].payLevels.find(l => l.level === payLevel);
                        if (!levelData) {
                           levelData = cpcData['7th'].payLevels.find(l => l.level.includes('/') && l.level.split('/').includes(payLevel));
                        }
                        if (levelData) {
                          if (!levelData.values.includes(basicPay)) {
                            const suggestedLevels = cpcData['7th'].payLevels.filter(l => l.values.includes(basicPay)).map(l => l.level);
                            setBasicPayWarning({ show: true, basicPay, payLevel, fieldName: `${type}.basicPay`, suggestedLevels });
                          } else {
                            form.clearErrors(`${type}.basicPay`);
                            form.clearErrors(`${type}.payLevel`);
                          }
                        }
                      }
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            {cpc === '5th' && (
              <div className="p-3 rounded-md border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                    <span>w.e.f. 01.04.2004: 50% Dearness Pay (DP) Merger</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {fifthCpcConfig.mergeDpInBasic
                      ? "01.04.2004 se Basic Pay column me basic pay + 50% DP (jaise 5000+2500) show hoga aur DA column me 11%/14%/17%/21% show hoga."
                      : "Basic Pay column me pure Basic show hoga aur 50% DP ko DA column me joda jayega."}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">Basic me merge:</span>
                  <Switch
                    checked={fifthCpcConfig.mergeDpInBasic}
                    onCheckedChange={(checked) => setFifthCpcConfig(prev => ({ ...prev, mergeDpInBasic: checked }))}
                  />
                </div>
              </div>
            )}
            <div className="space-y-4 rounded-md border p-4 bg-muted/20">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Annual Increment</h4>
                {cpc === '5th' && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                    5th CPC: Individual Anniversary Date
                  </span>
                )}
              </div>
              {cpc === '5th' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name={`${type}.incrementDate`} render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Date of Increment (DD/MM/YYYY)</FormLabel>
                        <FormDateInput 
                          field={field} 
                          label="Select Date (e.g. 15/03/1997)" 
                          onDateSelect={(date) => {
                            if (date) {
                              form.setValue(`${type}.incrementMonth`, String(date.getMonth() + 1), { shouldValidate: true, shouldDirty: true });
                            }
                          }}
                        />
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          5th CPC mein anniversary date (e.g. 15/03/1997) par increment lagta hai. Mid-month date par proration auto-calculate hoga.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name={`${type}.incrementMonth`} render={({ field }) => (
                      <FormItem>
                        <FormLabel>Increment Month</FormLabel>
                        <Select onValueChange={(value) => {
                          field.onChange(value);
                          const curDate = form.getValues(`${type}.incrementDate`);
                          if (curDate) {
                            const newDate = new Date(curDate);
                            newDate.setMonth(parseInt(value, 10) - 1);
                            form.setValue(`${type}.incrementDate`, newDate);
                          }
                        }} value={field.value ?? ''}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select a month" /></SelectTrigger></FormControl>
                          <SelectContent>{ALL_INCREMENT_MONTHS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                        </Select>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Date select karte hi month auto-fill ho jata hai.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField control={form.control} name={`${type}.incrementMonth`} render={({ field }) => (
                    <FormItem>
                      <FormLabel>Increment Month</FormLabel>
                      <Select onValueChange={(value) => {
                        field.onChange(value);
                        form.setValue(`${type}.incrementDate`, null as any);
                      }} value={field.value ?? ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select a month" /></SelectTrigger></FormControl>
                        <SelectContent>{INCREMENT_MONTHS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`${type}.incrementDate`} render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Date of next Increment (Optional)</FormLabel>
                      <FormDateInput field={field} label="Prorate Date" />
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}
            </div>
            <div className="space-y-4 rounded-md border p-4 bg-muted/20">
              <FormField
                control={form.control}
                name={`${type}.fixedBasicPayApplicable`}
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between">
                    <FormLabel>Fixed Basic Pay (Overrides Increment)</FormLabel>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )}
              />
              {isFixedBasicApplicable && (
                <div className="space-y-4 pt-2">
                  <FormField
                    control={form.control}
                    name={`${type}.fixedBasicPayValue`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fixed Basic Pay Amount</FormLabel>
                        <FormControl><Input type="number" placeholder="e.g., 52000" {...field} value={field.value ?? ''} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name={`${type}.fixedBasicPayFromDate`}
                      render={({ field }) => (
                        <FormItem><FormDateInput field={field} label="From Date" /></FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`${type}.fixedBasicPayToDate`}
                      render={({ field }) => (
                        <FormItem><FormDateInput field={field} label="To Date" /></FormItem>
                      )}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-4 rounded-md border p-4 bg-muted/20">
              <h4 className="font-medium">Pay Refixation (Optional)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField control={form.control} name={`${type}.refixedBasicPay`} render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Refixed Basic Pay</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="New basic pay" 
                        {...field} 
                        value={field.value ?? ''} 
                        className={fieldState.error ? "border-red-500 focus-visible:ring-red-500" : ""}
                        onBlur={(e) => {
                          field.onBlur();
                          const basicPay = Number(e.target.value);
                          if (!basicPay || isNaN(basicPay)) {
                            form.clearErrors(`${type}.refixedBasicPay`);
                            return;
                          }
                          const cpc = form.getValues(`${type}.cpc`);
                          const payLevel = form.getValues(`${type}.payLevel`);
                          if (cpc === "7th" && payLevel) {
                            let levelData = cpcData['7th'].payLevels.find(l => l.level === payLevel);
                            if (!levelData) {
                               levelData = cpcData['7th'].payLevels.find(l => l.level.includes('/') && l.level.split('/').includes(payLevel));
                            }
                            if (levelData) {
                              if (!levelData.values.includes(basicPay)) {
                                const suggestedLevels = cpcData['7th'].payLevels.filter(l => l.values.includes(basicPay)).map(l => l.level);
                                setBasicPayWarning({ show: true, basicPay, payLevel, fieldName: `${type}.refixedBasicPay`, suggestedLevels });
                              } else {
                                form.clearErrors(`${type}.refixedBasicPay`);
                              }
                            }
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name={`${type}.refixedBasicPayDate`} render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Refixation Date</FormLabel>
                    <FormDateInput field={field} label="Effective Date" />
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="space-y-4 rounded-md border p-4">
              <h4 className="font-medium">Applicable Allowances</h4>
              <div className="space-y-2">
                <FormField control={form.control} name={`${type}.daApplicable`} render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    <FormLabel className="font-normal">DA (Dearness Allowance)</FormLabel>
                  </FormItem>
                )} />
                {isDAApplicable && <FixedRateFields type={type} name="da" />}
              </div>
              <div className="space-y-2">
                <AllowanceField type={type} name="hra" label="HRA (House Rent Allowance)" />
              </div>
              <div className="space-y-2">
                <AllowanceField type={type} name="npa" label="NPA (Non-Practicing Allowance)" />
              </div>
              <div className="space-y-2">
                <FormField
                  control={form.control}
                  name={`${type}.taApplicable`}
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                      <FormLabel className="font-normal">TA (Transport Allowance)</FormLabel>
                    </FormItem>
                  )}
                />
                {isTAApplicable && (
                  <div className="space-y-2 pl-7 pt-2">
                    <FormField
                      control={form.control}
                      name={`${type}.doubleTaApplicable`}
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                          <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                          <FormLabel className="font-normal">Double Transport Allowance</FormLabel>
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <FormField
                        control={form.control}
                        name={`${type}.taFromDate`}
                        render={({ field }) => (
                          <FormItem><FormDateInput field={field} label="From Date" /></FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`${type}.taToDate`}
                        render={({ field }) => (
                          <FormItem><FormDateInput field={field} label="To Date" /></FormItem>
                        )}
                      />
                    </div>
                    <FixedRateFields type={type} name="ta" isAmount />
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-2 rounded-md border p-4">
              <h4 className="font-medium">Other Allowance</h4>
              <FormField control={form.control} name={`${type}.otherAllowanceName`} render={({ field }) => (
                <FormItem>
                  <FormLabel>Other Allowance Name</FormLabel>
                  <FormControl><Input placeholder="e.g., Special Duty Allowance" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name={`${type}.otherAllowance`} render={({ field }) => (
                <FormItem>
                  <FormLabel>Other Allowance Amount</FormLabel>
                  <FormControl><Input type="number" placeholder="e.g., 1500" {...field} value={field.value ?? ''} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              {otherAllowanceAmount > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  <FormField
                    control={form.control}
                    name={`${type}.otherAllowanceFromDate`}
                    render={({ field }) => (
                      <FormItem><FormDateInput field={field} label="From Date" /></FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`${type}.otherAllowanceToDate`}
                    render={({ field }) => (
                      <FormItem><FormDateInput field={field} label="To Date" /></FormItem>
                    )}
                  />
                </div>
              )}
              <FixedRateFields type={type} name="otherAllowance" isAmount />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const formatDisplayDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), "dd-MM-yy hh:mm a");
    } catch {
      return 'Invalid Date';
    }
  };

  const handleLoadClick = () => {
    if (authStatus !== 'authenticated') {
      openAuthModal();
    } else {
      setLoadDialogOpen(true);
    }
  };

  const numberToWords = (num: number): string => {
    if (!num || isNaN(num) || num === 0) return "Zero Only";

    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convertLessThanThousand = (n: number): string => {
      let word = '';
      if (n >= 100) {
        word += ones[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
      }
      if (n >= 10 && n < 20) {
        word += teens[n - 10] + ' ';
      } else {
        if (n >= 20) {
          word += tens[Math.floor(n / 10)] + ' ';
          n %= 10;
        }
        if (n > 0) {
          word += ones[n] + ' ';
        }
      }
      return word;
    };

    let n = Math.floor(Math.abs(num));
    if (n === 0) return "Zero Only";

    const remainder = n % 1000;
    let words = convertLessThanThousand(remainder);
    n = Math.floor(n / 1000);

    const units = ['Thousand', 'Lakh', 'Crore'];
    let unitIndex = 0;

    while (n > 0) {
      const chunk = n % 100;
      if (chunk > 0) {
        const unitName = units[Math.min(unitIndex, units.length - 1)];
        words = convertLessThanThousand(chunk) + unitName + ' ' + words;
      }
      n = Math.floor(n / 100);
      unitIndex++;
    }

    return words.replace(/\s+/g, ' ').trim() + " Only";
  };


  return (
    <>
      <AIValidationModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        data={aiScannedData}
        onConfirm={handleAiModalConfirm}
      />
      <RatesMatrixViewerModal
        isOpen={isRatesMatrixOpen}
        onClose={() => setIsRatesMatrixOpen(false)}
      />
      <DocumentScannerModal
        file={scanFile}
        onClose={() => setScanFile(null)}
        onUse={(f) => { setScanFile(null); processProformaFile(f); }}
        onSkip={(f) => { setScanFile(null); processProformaFile(f); }}
        onRetake={() => { fileInputRef.current?.click(); setScanFile(null); }}
      />
      <AIPricingModal
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
        isAdmin={isAdmin}
        onPaymentSuccess={() => {
          handleStartAiAudit();
        }}
      />
      <AIAuditReportModal
        isOpen={isAuditReportOpen}
        onClose={() => setIsAuditReportOpen(false)}
        auditResult={auditResult}
        isLoading={isAuditing}
      />
      <Dialog open={showDiffToast.show} onOpenChange={(open) => { if (!open) setShowDiffToast(prev => ({ ...prev, show: false })) }}>
        <DialogContent className="sm:max-w-md text-center p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">Total Arrear Difference</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center items-center py-2">
            <span className={cn("text-4xl font-extrabold tracking-tight", showDiffToast.diff > 0 ? "text-emerald-600 dark:text-emerald-500" : showDiffToast.diff < 0 ? "text-red-600 dark:text-red-500" : "text-gray-600")}>
              Rs. {showDiffToast.diff.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-muted-foreground text-sm">Arrear statement calculated successfully!</p>

          {/* AI Audit Prompt Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 via-purple-500/10 to-blue-500/10 border border-primary/20 text-left space-y-3 shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
              <span className="font-bold text-xs text-foreground">Verify with AI Audit?</span>
            </div>
            <p className="text-[12px] text-muted-foreground leading-relaxed">
              Ensure 100% compliance with official Pay Matrix stages, DA slabs, and HRA rules before printing or submitting.
            </p>
            <div className="flex gap-2 pt-1">
              <Button
                size="sm"
                onClick={() => {
                  setShowDiffToast(prev => ({ ...prev, show: false }));
                  handleStartAiAudit();
                }}
                className="w-full bg-primary text-primary-foreground font-semibold text-xs h-8 shadow-sm flex items-center justify-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Verify with AI</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDiffToast(prev => ({ ...prev, show: false }))}
                className="text-xs h-8"
              >
                Later
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={basicPayWarning?.show || false} onOpenChange={(open) => { if (!open) setBasicPayWarning(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-red-600 flex items-center gap-2">
              <Info className="h-6 w-6" /> Basic Pay Warning
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center space-y-4">
            <p className="text-muted-foreground text-[15px]">
              The basic pay <strong>Rs. {basicPayWarning?.basicPay}</strong> does not exist in <strong>Level {basicPayWarning?.payLevel}</strong> of the 7th CPC Pay Matrix.
            </p>
            {basicPayWarning?.suggestedLevels && basicPayWarning.suggestedLevels.length > 0 && (
              <p className="text-[15px] font-medium text-emerald-600 dark:text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 p-2 rounded-md border border-emerald-100 dark:border-emerald-900/50">
                This Basic Pay exists in Level: <strong>{basicPayWarning.suggestedLevels.join(', ')}</strong>
              </p>
            )}
            <p className="text-sm font-semibold text-amber-600">
              Please check your selected Pay Level and Basic Pay.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => {
              if (basicPayWarning?.fieldName) {
                form.setError(basicPayWarning.fieldName, { type: "manual", message: "Invalid basic pay for selected level." });
                if (!basicPayWarning.fieldName.endsWith('refixedBasicPay')) {
                  const payLevelFieldName = basicPayWarning.fieldName.replace('basicPay', 'payLevel') as any;
                  form.setError(payLevelFieldName, { type: "manual", message: "Invalid level for basic pay." });
                }
              }
              setBasicPayWarning(null);
            }} variant="default">
              Understood
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isScanning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="flex flex-col items-center p-8 bg-card rounded-2xl shadow-2xl border border-border animate-in zoom-in-95 duration-300">
             <Loader2 className="h-16 w-16 animate-spin text-primary mb-6" />
             <h2 className="text-2xl font-bold mb-2 text-foreground text-center">Analyzing Document</h2>
             <p className="text-muted-foreground text-center max-w-xs md:max-w-sm">
               Our AI is scanning your pay fixation proforma. This usually takes a few seconds...
             </p>
          </div>
        </div>
      )}


    <div id="app-main-root" className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8 md:py-12">
        <AuthModal />

        <header className="text-center mb-8 no-print">
          <div className="flex justify-end items-center gap-4">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  {dbConfigured ? (
                    isOnline ? <Wifi className="text-green-500" /> : <WifiOff className="text-red-500" />
                  ) : (
                    <WifiOff className="text-yellow-500" />
                  )}
                </TooltipTrigger>
                <TooltipContent>
                  {dbConfigured ? (
                    isOnline ? <p>Online: Connected to database</p> : <p>Offline: Changes will be saved locally and synced later.</p>
                  ) : (
                    <p>Database not configured. All data is being saved in your browser only.</p>
                  )}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : authStatus === 'authenticated' && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2 border-primary/20 bg-primary/5 hover:bg-primary/10">
                    <User className="h-4 w-4" />
                    <span className="font-semibold">{user.displayName || user.email}</span>
                    {isUnlimited() ? (
                      <Badge className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black text-[10px] font-black px-2 py-0.5 shadow-sm">
                        👑 UNLIMITED
                      </Badge>
                    ) : hasCredits() ? (
                      <Badge className="bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5">
                        ⚡ {credits} {credits === 1 ? "Credit" : "Credits"}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground border-border">
                        Free Plan
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 p-2">
                  <div className="p-2 border-b text-xs space-y-1">
                    <p className="font-bold text-foreground">{user.displayName || "User"}</p>
                    <p className="text-muted-foreground truncate">{user.email}</p>
                    <div className="pt-1.5 flex items-center justify-between text-[11px]">
                      <span>AI Verification:</span>
                      <strong className="text-primary font-bold">
                        {isUnlimited() ? "👑 Unlimited Access" : `⚡ ${credits} Credits Remaining`}
                      </strong>
                    </div>
                  </div>
                  <DropdownMenuItem onClick={() => setIsPricingModalOpen(true)} className="cursor-pointer text-xs mt-1">
                    <Sparkles className="mr-2 h-4 w-4 text-amber-500" />
                    <span>Upgrade / Buy AI Credits</span>
                  </DropdownMenuItem>
                  {canInstall && (
                    <DropdownMenuItem onClick={() => installApp()} className="cursor-pointer text-xs">
                      <Download className="mr-2 h-4 w-4" />
                      <span>Install app</span>
                    </DropdownMenuItem>
                  )}
                  {showIosHint && (
                    <p className="px-2 py-1.5 text-[11px] text-muted-foreground">
                      Install app: tap Share, then Add to Home Screen.
                    </p>
                  )}
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-xs text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="outline" onClick={() => openAuthModal()}>
                <User className="mr-2 h-4 w-4" /> Login / Signup
              </Button>
            )}

            <ThemeToggle />
          </div>
          <h1 className="font-headline text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-900 dark:from-blue-400 dark:via-indigo-400 dark:to-violet-400 bg-clip-text text-transparent tracking-tight">Arrear Ease</h1>
          <p className="text-muted-foreground mt-2 text-lg font-medium">A Simple Tool for Complex Salary Arrear Calculations</p>
          <p className="text-muted-foreground/80 mt-1 text-sm">For Central Govt and State Govt employees (5th, 6th & 7th Central Pay Commission)</p>
          <div className="mt-2">
            <span className="inline-block px-3 py-0.5 text-xs font-semibold bg-primary/10 text-primary rounded-full border border-primary/20">Dedicated to AMU by Zafar Ali Khan</span>
          </div>
        </header>

        <div className="flex flex-col sm:flex-row justify-end gap-2 mb-4 no-print">
          <input 
            type="file" 
            accept="image/*" 
            capture="environment" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange} 
          />
          <Button 
            onClick={handleScanClick} 
            disabled={isScanning} 
            className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200 border-0 active:scale-95"
          >
            {isScanning ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <>
                <Camera className="mr-1.5 h-4 w-4" />
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-300 animate-pulse" />
              </>
            )}
            {isScanning ? "Scanning..." : "Scan Pay Fixation"}
          </Button>
          <Button 
            variant="outline" 
            onClick={handleClearForm}
            className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 dark:border-rose-900/40 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
          >
            <Trash2 className="mr-2 h-4 w-4" /> Clear Form
          </Button>
          <Button 
            variant="outline" 
            onClick={handleLoadClick}
            className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 dark:border-emerald-900/40 dark:text-emerald-400 dark:hover:bg-emerald-950/40 transition-colors"
          >
            <FolderOpen className="mr-2 h-4 w-4" /> Load Saved Arrears
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setIsRatesMatrixOpen(true)}
            className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800 hover:border-indigo-300 dark:border-indigo-900/40 dark:text-indigo-400 dark:hover:bg-indigo-950/40 transition-colors shadow-xs"
          >
            <TableProperties className="mr-2 h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Rates & Pay Matrix
          </Button>
          <Dialog open={isLoadDialogOpen} onOpenChange={setLoadDialogOpen}>
            <DialogContent className="max-w-5xl lg:max-w-6xl w-[95vw]">
              <DialogHeader>
                <DialogTitle>Load Saved Arrear Statement</DialogTitle>
                <DialogDescription>Select a previously saved statement to view or print it again.</DialogDescription>
              </DialogHeader>
              <div className="py-2 px-1">
                <Input
                  placeholder="Search by Employee ID or Name... (Enter to load)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    if (isLoading || isDeletingStatement) return;
                    const result = getFilteredSavedStatements();
                    const q = searchQuery.trim().toLowerCase();
                    const exactId = result.filter(s => (s.employeeInfo?.employeeId || '').toLowerCase() === q);
                    const target = result.length === 1 ? result[0] : exactId[0];
                    if (target) {
                      loadStatement(target);
                    } else if (result.length > 1) {
                      toast({ title: `${result.length} statements found`, description: "Click Load on the one you want." });
                    } else {
                      toast({ variant: "destructive", title: "No statement found", description: "Check the Employee ID or name." });
                    }
                  }}
                  autoFocus
                  className="max-w-sm"
                />
              </div>
              <datalist id="appointed-as-load-options">{APPOINTED_OPTIONS.map((o) => <option key={o} value={o} />)}</datalist>
              <div className="max-h-[60vh] overflow-y-auto overflow-x-auto">
                {isLoading ? (
                  <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (() => {
                  const result = getFilteredSavedStatements();
                  return result.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="cursor-pointer hover:bg-muted/50 select-none" onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : prev === 'desc' ? null : 'asc')}>
                          <div className="flex items-center">
                            Employee
                            {sortDirection === 'asc' ? <ArrowUp className="ml-2 h-4 w-4" /> : sortDirection === 'desc' ? <ArrowDown className="ml-2 h-4 w-4" /> : <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground/50" />}
                          </div>
                        </TableHead>
                        <TableHead>Period</TableHead>
                        <TableHead className="min-w-[190px]">Appointed / Promoted as</TableHead>
                        <TableHead className="text-right">Difference</TableHead>
                        {isAdmin && <TableHead className="hidden lg:table-cell">User</TableHead>}
                        <TableHead className="hidden sm:table-cell">Saved On</TableHead>
                        <TableHead className="hidden 2xl:table-cell">Last Accessed</TableHead>
                        <TableHead className="text-right sticky right-0 bg-background shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] z-10">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.map(s => (
                        <TableRow key={s.id} className="group">
                          <TableCell className="font-medium whitespace-nowrap">
                            {s.isLocal && <TooltipProvider><Tooltip><TooltipTrigger asChild><span className="inline-block mr-2"><CloudUpload className="h-4 w-4 text-muted-foreground" /></span></TooltipTrigger><TooltipContent><p>Saved locally. Will sync when online.</p></TooltipContent></Tooltip></TooltipProvider>}
                            {s.employeeInfo.employeeId} {s.employeeInfo.employeeName}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground text-xs">
                            {s.employeeInfo.fromDate ? format(new Date(s.employeeInfo.fromDate), "dd-MM-yy") : "-"} - {s.employeeInfo.toDate ? format(new Date(s.employeeInfo.toDate), "dd-MM-yy") : "-"}
                          </TableCell>
                          <TableCell className="min-w-[190px] align-top">
                            <AppointedAsEditor
                              key={`${s.id}-${s.employeeInfo?.appointedAs || ""}`}
                              value={s.employeeInfo?.appointedAs || ""}
                              listId="appointed-as-load-options"
                              disabled={isLoading || isDeletingStatement}
                              onSave={(v) => saveAppointedAs(s, v)}
                            />
                          </TableCell>
                          <TableCell className="font-semibold text-right">
                            {s.totals?.difference?.toLocaleString('en-IN') || 0}
                          </TableCell>
                          {isAdmin && (
                            <TableCell className="hidden lg:table-cell text-xs">
                              <div className="flex items-center justify-between gap-1">
                                <div>
                                  <span className="font-medium text-foreground">{s.userName || 'N/A'}</span>
                                  <br />
                                  <span className="text-muted-foreground">{s.userEmail}</span>
                                </div>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 w-7 p-0 text-sky-600 hover:text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                                  title="Reassign to another user"
                                  onClick={() => {
                                    setReassignStmt(s);
                                    setSelectedNewOwnerUid(s.userId || "admin");
                                  }}
                                >
                                  <ArrowRightLeft className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                          <TableCell className="hidden sm:table-cell whitespace-nowrap text-xs text-muted-foreground">{formatDisplayDate(s.savedAt)}</TableCell>
                          <TableCell className="hidden 2xl:table-cell whitespace-nowrap text-xs text-muted-foreground">{formatDisplayDate(s.lastAccessedAt)}</TableCell>
                          <TableCell className="text-right sticky right-0 bg-background group-hover:bg-muted/50 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] z-10">
                            <div className="flex justify-end gap-2">
                              <Button size="sm" onClick={() => loadStatement(s)} disabled={isLoading || isDeletingStatement}>Load</Button>
                              <Button size="sm" variant="destructive" onClick={() => setStatementToDelete(s)} disabled={isLoading || isDeletingStatement} title="Delete statement"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No saved statements found.</p>
                  );
                })()}
              </div>
            </DialogContent>
          </Dialog>

          {/* Admin Reassign Owner Dialog */}
          <Dialog open={!!reassignStmt} onOpenChange={(open) => { if (!open) setReassignStmt(null); }}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ArrowRightLeft className="h-5 w-5 text-sky-600" /> Reassign Arrear Owner
                </DialogTitle>
                <DialogDescription>
                  Change which user account this arrear statement belongs to.
                </DialogDescription>
              </DialogHeader>
              {reassignStmt && (
                <div className="space-y-4 py-2">
                  <div className="rounded-md border p-3 bg-muted/30 text-xs space-y-1">
                    <div><span className="font-semibold">Employee:</span> {reassignStmt.employeeInfo.employeeId} {reassignStmt.employeeInfo.employeeName}</div>
                    <div><span className="font-semibold">Current Owner:</span> {reassignStmt.userName || "N/A"} ({reassignStmt.userEmail || "No Email"})</div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="newOwnerSelect" className="text-xs font-semibold">Select New User / Owner:</Label>
                    <Select
                      value={selectedNewOwnerUid}
                      onValueChange={setSelectedNewOwnerUid}
                    >
                      <SelectTrigger id="newOwnerSelect" className="w-full text-xs">
                        <SelectValue placeholder="Select user..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        <SelectItem value="admin" className="text-xs">
                          Admin (Self - {user?.displayName || "Zafar Ali Khan"})
                        </SelectItem>
                        {registeredUsers.filter(u => u.email !== "amulivealigarh@gmail.com").map(u => (
                          <SelectItem key={u.uid} value={u.uid} className="text-xs">
                            {u.displayName || "User"} ({u.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setReassignStmt(null)} disabled={isReassigning}>
                  Cancel
                </Button>
                <Button
                  className="bg-sky-600 hover:bg-sky-700 text-white"
                  disabled={isReassigning}
                  onClick={() => {
                    if (!reassignStmt) return;
                    if (selectedNewOwnerUid === "admin") {
                      handleReassignStatement(reassignStmt.id, {
                        uid: user!.uid,
                        displayName: user!.displayName || "Admin",
                        email: user!.email || "amulivealigarh@gmail.com",
                      });
                    } else {
                      const target = registeredUsers.find(u => u.uid === selectedNewOwnerUid);
                      if (target) {
                        handleReassignStatement(reassignStmt.id, target);
                      }
                    }
                  }}
                >
                  {isReassigning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserCheck className="mr-2 h-4 w-4" />}
                  Confirm Reassign
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Statement Confirmation Alert Dialog */}
          <AlertDialog open={!!statementToDelete} onOpenChange={(open) => { if (!open) setStatementToDelete(null); }}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <Trash2 className="h-5 w-5" /> Delete Arrear Statement?
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-3 pt-2 text-sm text-muted-foreground">
                    <p>
                      Are you sure you want to permanently delete this saved arrear statement? This action cannot be undone.
                    </p>
                    {statementToDelete && (
                      <div className="rounded-md border p-3 bg-muted/40 text-foreground font-medium text-xs space-y-1">
                        <div><span className="text-muted-foreground font-normal">Employee ID:</span> {statementToDelete.employeeInfo?.employeeId || "N/A"}</div>
                        <div><span className="text-muted-foreground font-normal">Name:</span> {statementToDelete.employeeInfo?.employeeName || "N/A"}</div>
                        <div><span className="text-muted-foreground font-normal">Period:</span> {statementToDelete.employeeInfo?.fromDate ? format(new Date(statementToDelete.employeeInfo.fromDate), "dd-MM-yyyy") : "-"} to {statementToDelete.employeeInfo?.toDate ? format(new Date(statementToDelete.employeeInfo.toDate), "dd-MM-yyyy") : "-"}</div>
                        <div><span className="text-muted-foreground font-normal">Net Difference:</span> Rs. {statementToDelete.totals?.difference?.toLocaleString('en-IN') || 0}</div>
                        {statementToDelete.userEmail && <div><span className="text-muted-foreground font-normal">Saved By:</span> {statementToDelete.userName || "User"} ({statementToDelete.userEmail})</div>}
                      </div>
                    )}
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeletingStatement} onClick={() => setStatementToDelete(null)}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  className="bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-600"
                  disabled={isDeletingStatement}
                  onClick={async (e) => {
                    e.preventDefault();
                    if (statementToDelete) {
                      await deleteStatement(statementToDelete.id, statementToDelete.isLocal);
                    }
                  }}
                >
                  {isDeletingStatement ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                  Yes, Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {authStatus === 'authenticated' && (
            <Button
              variant="outline"
              asChild
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 dark:border-emerald-900/40 dark:text-emerald-400 dark:hover:bg-emerald-950/40 transition-colors"
            >
              <Link href="/summaries">
                <ListChecks className="mr-2 h-4 w-4" /> Arrear Summaries
              </Link>
            </Button>
          )}
          {authStatus === 'authenticated' && (
            <Button
              variant="outline"
              asChild
              className="border-amber-200 text-amber-700 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 dark:border-amber-900/40 dark:text-amber-400 dark:hover:bg-amber-950/40 transition-colors"
            >
              <Link href="/pay-fixations">
                <Images className="mr-2 h-4 w-4" /> Pay Fixations
              </Link>
            </Button>
          )}
          {authStatus === 'authenticated' && isAdmin && (
            <>
              <Button 
                variant="outline" 
                asChild
                className="border-sky-200 text-sky-700 hover:bg-sky-50 hover:text-sky-800 hover:border-sky-300 dark:border-sky-900/40 dark:text-sky-400 dark:hover:bg-sky-950/40 transition-colors"
              >
                <Link href="/users">
                  <Users className="mr-2 h-4 w-4" /> User Management
                </Link>
              </Button>
              <Button 
                variant="outline" 
                asChild
                className="border-purple-200 text-purple-700 hover:bg-purple-50 hover:text-purple-800 hover:border-purple-300 dark:border-purple-900/40 dark:text-purple-400 dark:hover:bg-purple-950/40 transition-colors"
              >
                <Link href="/rates">
                  <Settings className="mr-2 h-4 w-4" /> Rate Configuration
                </Link>
              </Button>
            </>
          )}
        </div>

        <Form {...form}>
          <form id="arrear-form" onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-8 no-print">
            {/* Top row: Employee Details & Calculation Period side-by-side */}
            {/* 5 : 7 split — the employee card is short, the period card has more fields */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <Card id="employee-details-card" className="lg:col-span-5 border-t-4 border-t-blue-500 border-border/80 shadow-sm hover:shadow-md transition-shadow bg-card flex flex-col justify-between">
                <div>
                  <CardHeader className="pb-3 border-b bg-blue-50/40 dark:bg-blue-950/20">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2.5 text-base font-semibold text-blue-950 dark:text-blue-100">
                        <span className="p-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                          <User className="h-4 w-4" />
                        </span> 
                        Employee Details
                      </CardTitle>
                      {authStatus === 'authenticated' && isAdmin && (
                        <div className="flex items-center gap-1.5 bg-background/90 border border-blue-200 dark:border-blue-900/60 rounded-md px-2.5 py-1 text-xs shadow-2xs">
                          <span className="font-semibold text-muted-foreground whitespace-nowrap">Assigned User:</span>
                          <Select
                            value={assignedOwner?.uid || "admin"}
                            onValueChange={(val) => {
                              if (val === "admin") {
                                setAssignedOwner(null);
                              } else {
                                const u = registeredUsers.find((r) => r.uid === val);
                                if (u) setAssignedOwner(u);
                              }
                            }}
                          >
                            <SelectTrigger className="h-7 border-0 bg-transparent text-xs font-medium focus:ring-0 p-0 text-blue-700 dark:text-blue-300 w-auto min-w-[140px] max-w-[220px]">
                              <SelectValue placeholder="Select Owner" />
                            </SelectTrigger>
                            <SelectContent className="max-h-60 max-w-[320px]">
                              <SelectItem value="admin" className="text-xs">
                                Admin (Self - {user?.displayName || "Zafar Ali Khan"})
                              </SelectItem>
                              {registeredUsers.filter((u) => u.email !== "amulivealigarh@gmail.com").map((u) => (
                                <SelectItem key={u.uid} value={u.uid} className="text-xs">
                                  {u.displayName || "User"} ({u.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                      <FormField control={form.control} name="employeeId" render={({ field }) => (<FormItem> <FormLabel>Employee ID</FormLabel> <FormControl><Input placeholder="Employee ID" {...field} maxLength={5} onChange={(e) => { const val = e.target.value.replace(/\D/g, '').slice(0, 5); field.onChange(val); }} /></FormControl> <FormMessage /> </FormItem>)} />
                      <FormField control={form.control} name="employeeName" render={({ field }) => (<FormItem> <FormLabel>Employee Name</FormLabel> <FormControl><Input placeholder="Full Name" {...field} /></FormControl> <FormMessage /> </FormItem>)} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                      <FormField control={form.control} name="designation" render={({ field }) => (<FormItem> <FormLabel>Designation</FormLabel> <FormControl><Input placeholder="Designation" {...field} /></FormControl> <FormMessage /> </FormItem>)} />
                      <FormField control={form.control} name="department" render={({ field }) => (<FormItem> <FormLabel>Department</FormLabel> <FormControl><Input placeholder="Department" {...field} /></FormControl> <FormMessage /> </FormItem>)} />
                      <FormField control={form.control} name="salaryRegisterNo" render={({ field }) => (<FormItem> <FormLabel>Salary Register No.</FormLabel> <FormControl><Input placeholder="e.g., 88IIIU" {...field} /></FormControl> <FormMessage /> </FormItem>)} />
                      <FormField control={form.control} name="appointedAs" render={({ field }) => (<FormItem> <FormLabel>Appointed / Promoted as</FormLabel> <FormControl><Input placeholder="e.g., Professor (CAS)" list="appointed-as-options" {...field} value={field.value ?? ""} /></FormControl> <p className="text-[11px] text-muted-foreground">Pick from list or type. Summary reason: <strong>{shortAppointedReason(field.value) || "—"}</strong></p> <datalist id="appointed-as-options">{APPOINTED_OPTIONS.map((o) => <option key={o} value={o} />)}</datalist> <FormMessage /> </FormItem>)} />
                    </div>
                  </CardContent>
                </div>
              </Card>

              <Card className="lg:col-span-7 border-t-4 border-t-amber-500 border-border/80 shadow-sm hover:shadow-md transition-shadow bg-card flex flex-col justify-between">
                <div>
                  <CardHeader className="pb-3 border-b bg-amber-50/40 dark:bg-amber-950/20">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2.5 text-base font-semibold text-amber-950 dark:text-amber-100">
                        <span className="p-1.5 rounded-lg bg-amber-500 text-white shadow-sm shadow-amber-500/20">
                          <CalendarDays className="h-4 w-4" />
                        </span> 
                        Calculation Period & Pay Details
                      </CardTitle>
                      {statement && statement.periods && (
                        <div className="flex items-center gap-2 lg:gap-4 no-print">
                          <Button 
                            type="button"
                            variant="outline" 
                            size="sm"
                            disabled={currentPeriodIndex === 0} 
                            onClick={() => loadPeriodIntoForm(currentPeriodIndex - 1)}
                          >
                            <ArrowLeft className="h-4 w-4" />
                          </Button>
                          <span className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                            Period {currentPeriodIndex + 1} of {Math.max(currentPeriodIndex + 1, statement.periods.length)}
                          </span>
                          <Button 
                            type="button"
                            variant="outline" 
                            size="sm"
                            disabled={currentPeriodIndex >= statement.periods.length - 1} 
                            onClick={() => loadPeriodIntoForm(currentPeriodIndex + 1)}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                          {statement.periods.length > 1 && currentPeriodIndex < statement.periods.length && (
                            <Button 
                              type="button"
                              variant="ghost" 
                              size="sm"
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 px-2"
                              onClick={() => handleDeletePeriod(currentPeriodIndex)}
                              title={`Delete Period ${currentPeriodIndex + 1}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="fromDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>From Date</FormLabel><FormDateInput field={field} /><FormMessage /></FormItem>)} />
                      <FormField control={form.control} name="toDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>To Date</FormLabel><FormDateInput field={field} /><FormMessage /></FormItem>)} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="payFixationRef" render={({ field }) => (<FormItem><FormLabel>Pay Fixation Reference</FormLabel><FormControl><Input placeholder="Reference No." {...field} /></FormControl></FormItem>)} />
                      <FormField control={form.control} name="remark" render={({ field }) => (<FormItem><FormLabel>Remark (Optional)</FormLabel><FormControl><Input placeholder="Any remark for pay fixation..." {...field} /></FormControl><p className="text-xs text-muted-foreground mt-1">This will be printed below the statement table.</p></FormItem>)} />
                    </div>
                    {/* City class for HRA / TA / CCA — default Aligarh */}
                    <div className="rounded-lg border border-border/60 p-3 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">City Class (HRA / TA)</p>
                          <p className="text-xs text-muted-foreground">Default is Aligarh. Change only if the employee was posted in another city during this period.</p>
                        </div>
                        <Select value={currentCityPresetId} onValueChange={applyCityPreset}>
                          <SelectTrigger className="sm:w-[260px]"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CITY_PRESETS.map(p => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
                            <SelectItem value="custom" disabled>Custom (set below)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <FormField control={form.control} name="hraCityClass" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">HRA Class (6th/7th CPC)</FormLabel>
                            <Select value={field.value || DEFAULT_CITY_SETTINGS.hraCityClass} onValueChange={field.onChange}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>{HRA_CITY_CLASSES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="taCityType" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">TA City (all CPC)</FormLabel>
                            <Select value={field.value || DEFAULT_CITY_SETTINGS.taCityType} onValueChange={field.onChange}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>{TA_CITY_TYPES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="fifthCpcCityClass" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">5th CPC Class (HRA/CCA)</FormLabel>
                            <Select value={field.value || DEFAULT_CITY_SETTINGS.fifthCpcCityClass} onValueChange={field.onChange}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>{FIFTH_CPC_CITY_CLASSES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        X: Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Ahmedabad, Pune · Y: Aligarh, Lucknow, Kanpur, Jaipur etc. · Z: other places.
                        Higher TA city: Delhi, Mumbai, Kolkata, Chennai, Lucknow, Kanpur, Ghaziabad etc. (as per TA order Annexure).
                      </p>
                    </div>
                    {(() => {
                      const savedCopy = loadedStatementId ? savedStatements.find((s) => s.id === loadedStatementId) : undefined;
                      const cloudId = loadedStatementId && authStatus === 'authenticated' && isOnline && dbConfigured && savedCopy && !savedCopy.isLocal ? loadedStatementId : null;
                      const empName = watchedEmployeeName || statement?.employeeInfo?.employeeName || '';
                      const empId = watchedEmployeeId || statement?.employeeInfo?.employeeId || '';
                      return (
                        <PayFixationPanel
                          statementId={cloudId}
                          ownerId={savedCopy?.userId || assignedOwner?.uid || user?.uid || ''}
                          uid={user?.uid || ''}
                          isAdmin={isAdmin}
                          userEmail={user?.email || ''}
                          signedIn={authStatus === 'authenticated'}
                          employeeLabel={`${empName || 'Employee'}${empId ? ` (${empId})` : ''}`}
                          fileBase={`${empId}_${empName}`}
                          pending={pendingPayFix}
                          onPendingChange={setPendingPayFix}
                          refreshKey={payFixRefresh}
                          onToast={(t) => toast(t)}
                        />
                      );
                    })()}
                  </CardContent>
                </div>
              </Card>
            </div>

            {/* Bottom: Salary Components Card full width */}
            <div>
              <Card className="border-t-4 border-t-indigo-600 border-border/80 shadow-sm hover:shadow-md transition-shadow bg-card">
                <CardHeader className="pb-3 border-b bg-indigo-50/40 dark:bg-indigo-950/20">
                  <CardTitle className="flex items-center gap-2.5 text-base font-semibold text-indigo-950 dark:text-indigo-100">
                    <span className="p-1.5 rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-500/20">
                      <FileText className="h-4 w-4" />
                    </span> 
                    Salary Components
                  </CardTitle>
                  <CardDescription>Define salary structures before and after the revision.</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <Tabs id="salary-components-tabs" value={salaryTab} onValueChange={(v) => setSalaryTab(v as 'paid' | 'toBePaid')} className="w-full scroll-mt-20">
                    <TabsList className="grid w-full grid-cols-2 p-1.5 bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-2xl gap-3 h-auto shadow-xs">
                      <TabsTrigger 
                        value="paid" 
                        className="group relative border-2 border-amber-500/70 dark:border-amber-500/60 bg-amber-500/10 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 hover:border-amber-600 data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-500 data-[state=active]:to-orange-500 data-[state=active]:border-amber-600 data-[state=active]:text-white dark:data-[state=active]:text-white font-bold transition-all duration-200 shadow-xs data-[state=active]:shadow-md data-[state=active]:shadow-amber-500/30 rounded-xl py-3 px-4 flex items-center justify-center gap-2.5 text-sm sm:text-base cursor-pointer hover:scale-[1.008] active:scale-[0.99]"
                      >
                        <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white transition-colors">
                          <History className="h-4 w-4" />
                        </span>
                        <span className="tracking-tight font-bold">Already Paid</span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-amber-300/80 dark:border-amber-700/60 bg-amber-100/80 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 group-data-[state=active]:border-white/30 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white transition-colors hidden sm:inline-block">
                          Pre-revised
                        </span>
                      </TabsTrigger>
                      <TabsTrigger 
                        value="toBePaid" 
                        className="group relative border-2 border-emerald-500/70 dark:border-emerald-500/60 bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-500/20 hover:border-emerald-600 data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-600 data-[state=active]:to-teal-600 data-[state=active]:border-emerald-600 data-[state=active]:text-white dark:data-[state=active]:text-white font-bold transition-all duration-200 shadow-xs data-[state=active]:shadow-md data-[state=active]:shadow-emerald-500/30 rounded-xl py-3 px-4 flex items-center justify-center gap-2.5 text-sm sm:text-base cursor-pointer hover:scale-[1.008] active:scale-[0.99]"
                      >
                        <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white transition-colors">
                          <TrendingUp className="h-4 w-4" />
                        </span>
                        <span className="tracking-tight font-bold">To be Paid</span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-100/80 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 group-data-[state=active]:border-white/30 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white transition-colors hidden sm:inline-block">
                          Revised Due
                        </span>
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="paid" className="mt-4 focus-visible:outline-none">{renderSalaryFields("paid")}</TabsContent>
                    <TabsContent value="toBePaid" className="mt-4 focus-visible:outline-none">{renderSalaryFields("toBePaid")}</TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            <div className="flex items-center justify-center pt-2 gap-3 flex-wrap">
              <Button type="submit" disabled={isLoading || (!!(statement && statement.periods) && currentPeriodIndex < statement.periods.length && !isCalcFieldDirty)} size="lg" className="w-full sm:w-auto font-bold text-lg px-10 py-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all rounded-xl border-0 disabled:opacity-50 disabled:scale-100">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Calculator className="mr-2 h-5 w-5" />
                    {(!statement || !statement.periods) ? "Calculate Arrears" : (currentPeriodIndex < statement.periods.length ? "Recalculate Arrears" : "Calculate & Append")}
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={handleForceRecalculate}
                disabled={isLoading}
                variant="outline"
                size="icon"
                className="h-14 w-14 rounded-xl border-2 border-indigo-200 dark:border-indigo-800/60 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all group shrink-0"
                title="Force Recalculate (Click to re-calculate anytime with latest rules & rates, even if Calculate button is inactive)"
              >
                <RotateCcw className={cn("h-5 w-5 transition-transform duration-500 group-hover:-rotate-180", isLoading && "animate-spin")} />
                <span className="sr-only">Force Recalculate</span>
              </Button>
              {statement && statement.periods && currentPeriodIndex === statement.periods.length && (
                <Button type="button" onClick={() => loadPeriodIntoForm(statement.periods!.length - 1)} size="lg" variant="outline" className="font-bold text-lg px-8 py-6 text-slate-600 border-slate-300 hover:bg-slate-100 rounded-xl">
                  Cancel Append
                </Button>
              )}
            </div>
          </form>
        </Form>

        {statement && (
          <div id="statement-section" className="mt-12">
            <div className="printable-area page">
              <Card id="printable-statement-card" className="border-border/80 shadow-md print:p-0 print:border-none print:shadow-none overflow-hidden">
                <CardHeader className="flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-muted/20 border-b print:bg-transparent print:p-0 print:pb-4 print:text-center print:items-center print:w-full">
                  <div className="w-full text-left print:text-center print:mx-auto">
                    <CardTitle className="font-headline text-3xl print:text-center print:text-2xl print:font-bold text-primary print:text-black">
                      {statement.totals.difference < 0 ? "Recovery Statement" : "Arrear Statement"}
                    </CardTitle>
                    <CardDescription className="print:text-center print:text-black print:text-sm mt-1">
                      <span className="text-lg md:text-xl font-bold text-foreground print:text-black print:!text-[13pt] tracking-tight inline-block mb-0.5">
                        {statement.employeeInfo.employeeName} ({statement.employeeInfo.employeeId})
                      </span>
                      <br />
                      <span className="text-muted-foreground print:text-black text-xs sm:text-sm">
                        {statement.employeeInfo.designation}, {statement.employeeInfo.department}
                        {statement.employeeInfo.salaryRegisterNo ? ` (${statement.employeeInfo.salaryRegisterNo})` : ''}
                      </span>
                      {commonPayFixationRef && (
                        <div className="text-xs sm:text-sm print:text-xs font-semibold text-foreground print:text-black mt-0.5">
                          {/^ref(\.|:|\s)/i.test(commonPayFixationRef) ? (
                            commonPayFixationRef
                          ) : (
                            <><strong>Ref:</strong> {commonPayFixationRef}</>
                          )}
                        </div>
                      )}
                      {statement.periods && statement.periods.length > 0 ? (
                        <div className="mt-1.5 space-y-0.5 print:space-y-0.5">
                          {statement.periods.map((p, idx) => (
                            <div 
                              key={p.id} 
                              className="text-[11px] sm:text-xs print:text-[8pt] print:leading-tight text-muted-foreground print:text-black flex flex-wrap items-center justify-start print:justify-center gap-x-1.5 gap-y-0.5"
                            >
                              {statement.periods!.length > 1 && (
                                <span className="inline-block bg-primary/10 text-primary print:bg-transparent print:border print:border-black print:text-black font-semibold text-[8.5px] print:text-[7pt] uppercase tracking-wider px-1.5 py-0 rounded shrink-0">
                                  P-{idx + 1}
                                </span>
                              )}
                              {(p.formData.paid?.basicPay != null || p.formData.toBePaid?.basicPay != null) && (
                                <>
                                  {p.formData.paid?.basicPay != null && (
                                    <span className="shrink-0">
                                      <strong>Pre-revised:</strong> {p.formData.paid.payLevel ? `${getPayLevelDisplay(p.formData.paid.cpc, p.formData.paid.payLevel)} ` : ''}(Basic: Rs. {Number(p.formData.paid.basicPay).toLocaleString('en-IN')})
                                    </span>
                                  )}
                                  {p.formData.paid?.basicPay != null && p.formData.toBePaid?.basicPay != null && (
                                    <span className="font-normal text-muted-foreground/60 print:text-black shrink-0">|</span>
                                  )}
                                  {p.formData.toBePaid?.basicPay != null && (
                                    <span className="shrink-0">
                                      <strong>Revised:</strong> {p.formData.toBePaid.payLevel ? `${getPayLevelDisplay(p.formData.toBePaid.cpc, p.formData.toBePaid.payLevel)} ` : ''}(Basic: Rs. {Number(p.formData.toBePaid.basicPay).toLocaleString('en-IN')})
                                    </span>
                                  )}
                                </>
                              )}
                              {hasMultipleDistinctRefs && p.formData.payFixationRef && (
                                <>
                                  <span className="font-normal text-muted-foreground/60 print:text-black shrink-0">|</span>
                                  <span className="shrink-0">
                                    {/^ref(\.|:|\s)/i.test(p.formData.payFixationRef) ? (
                                      p.formData.payFixationRef
                                    ) : (
                                      <><strong>Ref:</strong> {p.formData.payFixationRef}</>
                                    )}
                                  </span>
                                </>
                              )}
                              {p.formData.fromDate && p.formData.toDate && (
                                <>
                                  <span className="font-normal text-muted-foreground/60 print:text-black shrink-0">|</span>
                                  <span className="shrink-0">
                                    <strong>Period:</strong> {format(new Date(p.formData.fromDate), "dd/MM/yyyy")} to {format(new Date(p.formData.toDate), "dd/MM/yyyy")}
                                  </span>
                                </>
                              )}
                              <span className="font-normal text-muted-foreground/60 print:hidden shrink-0">|</span>
                              <span className="shrink-0 print:hidden">
                                <strong>City:</strong> {cityLabel(resolveCitySettings(p.formData), p.formData.paid?.cpc === '5th' || p.formData.toBePaid?.cpc === '5th')}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-1 text-[11px] sm:text-xs print:text-[8pt] print:leading-tight text-muted-foreground print:text-black flex flex-wrap items-center justify-start print:justify-center gap-x-1.5 gap-y-0.5">
                          {(statement.employeeInfo.paid?.basicPay != null || statement.employeeInfo.toBePaid?.basicPay != null) && (
                            <>
                              {statement.employeeInfo.paid?.basicPay != null && (
                                <span className="shrink-0">
                                  <strong>Pre-revised:</strong> {statement.employeeInfo.paid.payLevel ? `${getPayLevelDisplay(statement.employeeInfo.paid.cpc, statement.employeeInfo.paid.payLevel)} ` : ''}(Basic: Rs. {Number(statement.employeeInfo.paid.basicPay).toLocaleString('en-IN')})
                                </span>
                              )}
                              {statement.employeeInfo.paid?.basicPay != null && statement.employeeInfo.toBePaid?.basicPay != null && (
                                <span className="font-normal text-muted-foreground/60 print:text-black shrink-0">|</span>
                              )}
                              {statement.employeeInfo.toBePaid?.basicPay != null && (
                                <span className="shrink-0">
                                  <strong>Revised:</strong> {statement.employeeInfo.toBePaid.payLevel ? `${getPayLevelDisplay(statement.employeeInfo.toBePaid.cpc, statement.employeeInfo.toBePaid.payLevel)} ` : ''}(Basic: Rs. {Number(statement.employeeInfo.toBePaid.basicPay).toLocaleString('en-IN')})
                                </span>
                              )}
                            </>
                          )}
                          {!commonPayFixationRef && statement.employeeInfo.payFixationRef && (
                            <>
                              <span className="font-normal text-muted-foreground/60 print:text-black shrink-0">|</span>
                              <span className="shrink-0">
                                {/^ref(\.|:|\s)/i.test(statement.employeeInfo.payFixationRef) ? (
                                  statement.employeeInfo.payFixationRef
                                ) : (
                                  <><strong>Ref:</strong> {statement.employeeInfo.payFixationRef}</>
                                )}
                              </span>
                            </>
                          )}
                          {statement.employeeInfo.fromDate && statement.employeeInfo.toDate && (
                            <>
                              {(statement.employeeInfo.paid?.basicPay != null || statement.employeeInfo.toBePaid?.basicPay != null) && (
                                <span className="font-normal text-muted-foreground/60 print:text-black shrink-0">|</span>
                              )}
                              <span className="shrink-0">
                                <strong>Period:</strong> {format(new Date(statement.employeeInfo.fromDate), "dd/MM/yyyy")} to {format(new Date(statement.employeeInfo.toDate), "dd/MM/yyyy")}
                              </span>
                            </>
                          )}
                          <span className="font-normal text-muted-foreground/60 print:hidden shrink-0">|</span>
                          <span className="shrink-0 print:hidden">
                            <strong>City:</strong> {cityLabel(resolveCitySettings(statement.employeeInfo), statement.employeeInfo.paid?.cpc === '5th' || statement.employeeInfo.toBePaid?.cpc === '5th')}
                          </span>
                        </div>
                      )}
                      {(() => {
                        const groups = statement.periods && statement.periods.length > 0
                          ? statement.periods.map((p, idx) => ({ tag: statement.periods!.length > 1 ? `P-${idx + 1}` : "", notes: allowancePeriodNotes(p.formData as any) }))
                          : [{ tag: "", notes: allowancePeriodNotes(statement.employeeInfo as any) }];
                        const shown = groups.filter((g) => g.notes.length > 0);
                        if (shown.length === 0) return null;
                        return (
                          <div className="mt-1.5 space-y-0.5 text-[11px] sm:text-xs print:text-[8pt] print:leading-tight text-muted-foreground print:text-black" data-testid="allowance-period-notes">
                            {shown.map((g, i) => (
                              <div key={i}>
                                {g.tag ? <strong>{g.tag}: </strong> : null}
                                <strong>Allowance period:</strong> {g.notes.map(allowanceNoteText).join(" · ")}
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </CardDescription>
                  </div>
                    <div className="flex flex-wrap gap-2 no-print">
                    {/* AI Statement Audit Trigger */}
                    <Button
                      onClick={handleStartAiAudit}
                      disabled={isLoading || isAuditing}
                      className={cn(
                        "font-semibold shadow-sm text-white transition-all flex items-center gap-1.5",
                        (statement as any)?.aiAuditResult
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                      )}
                    >
                      {isAuditing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (statement as any)?.aiAuditResult ? (
                        <ShieldCheck className="h-4 w-4 text-emerald-200" />
                      ) : (
                        <Sparkles className="h-4 w-4 text-amber-300" />
                      )}
                      <span>
                        {(statement as any)?.aiAuditResult
                          ? "View AI Audit Certificate"
                          : "Audit Sheet with AI"}
                      </span>
                    </Button>

                    <Button onClick={handlePrepareNextPeriod} disabled={isLoading} variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-50 hover:text-purple-800 shadow-sm font-medium dark:border-purple-900/40 dark:text-purple-400 dark:hover:bg-purple-950/40">
                      <Plus className="mr-2 h-4 w-4" /> Add Period
                    </Button>
                    <Button onClick={handleSaveOrUpdate} disabled={isLoading} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm font-medium">
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (loadedStatementId ? <Edit className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />)}
                      {loadedStatementId ? "Update Arrear" : "Save Arrear"}
                    </Button>
                    {loadedStatementId && (
                      <Button onClick={handleCopy} variant="outline" disabled={isLoading || authStatus !== 'authenticated'} className="border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-900/40 dark:text-blue-400 dark:hover:bg-blue-950/40">
                        <Copy className="mr-2 h-4 w-4" /> Copy Arrear
                      </Button>
                    )}
                    <Button onClick={handlePrint} variant="outline" className="border-primary/40 text-primary hover:bg-primary/10 shadow-sm font-medium">
                      <Download className="mr-2 h-4 w-4" /> Print / Download PDF
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="print:p-0 pt-4">
                  <div className="overflow-x-auto">
                    <Table className="min-w-full">
                      <colgroup>
                        <col style={{ width: colWidths.month }} />
                        {/* Drawn group */}
                        <col style={{ width: colWidths.basic }} />
                        <col style={{ width: colWidths.da }} />
                        {activeCols.hra && <col style={{ width: colWidths.hra }} />}
                        {activeCols.npa && <col style={{ width: colWidths.npa }} />}
                        {activeCols.ta && <col style={{ width: colWidths.ta }} />}
                        {activeCols.other && <col style={{ width: colWidths.other }} />}
                        <col style={{ width: colWidths.total }} />
                        {/* Due group */}
                        <col style={{ width: colWidths.basic }} />
                        <col style={{ width: colWidths.da }} />
                        {activeCols.hra && <col style={{ width: colWidths.hra }} />}
                        {activeCols.npa && <col style={{ width: colWidths.npa }} />}
                        {activeCols.ta && <col style={{ width: colWidths.ta }} />}
                        {activeCols.other && <col style={{ width: colWidths.other }} />}
                        <col style={{ width: colWidths.total }} />
                        {/* Difference */}
                        <col style={{ width: colWidths.diff }} />
                      </colgroup>
                      <TableHeader>
                        <TableRow>
                          <TableHead rowSpan={2} className="text-center align-middle border-r month-col bg-muted/50 print:bg-transparent">Month</TableHead>
                          <TableHead colSpan={subColsCount} className="text-center border-r bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200 font-semibold print:bg-transparent print:text-black">Amount Drawn</TableHead>
                          <TableHead colSpan={subColsCount} className="text-center border-r bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200 font-semibold print:bg-transparent print:text-black">Amount Due</TableHead>
                          <TableHead rowSpan={2} className="text-center align-middle diff-col bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 font-bold print:bg-transparent print:text-black">Difference</TableHead>
                        </TableRow>
                        <TableRow>
                          {/* Drawn Subheaders */}
                          <TableHead className="text-right bg-blue-50/40 dark:bg-blue-950/20 text-xs font-semibold print:bg-transparent">
                            {isDrawnDpIncluded ? "Basic + DP" : "Basic"}
                          </TableHead>
                          <TableHead className="text-right bg-blue-50/40 dark:bg-blue-950/20 text-xs font-semibold print:bg-transparent">DA</TableHead>
                          {activeCols.hra && <TableHead className="text-right bg-blue-50/40 dark:bg-blue-950/20 text-xs font-semibold print:bg-transparent">HRA</TableHead>}
                          {activeCols.npa && <TableHead className="text-right bg-blue-50/40 dark:bg-blue-950/20 text-xs font-semibold print:bg-transparent">NPA</TableHead>}
                          {activeCols.ta && <TableHead className="text-right bg-blue-50/40 dark:bg-blue-950/20 text-xs font-semibold print:bg-transparent">TA</TableHead>}
                          {activeCols.other && <TableHead className="text-right bg-blue-50/40 dark:bg-blue-950/20 text-xs font-semibold print:bg-transparent">Other</TableHead>}
                          <TableHead className="text-right font-bold border-r total-col bg-blue-100/50 dark:bg-blue-900/30 text-blue-950 dark:text-blue-100 print:bg-transparent print:text-black">Total</TableHead>

                          {/* Due Subheaders */}
                          <TableHead className="text-right bg-indigo-50/40 dark:bg-indigo-950/20 text-xs font-semibold print:bg-transparent">
                            {isDueDpIncluded ? "Basic + DP" : "Basic"}
                          </TableHead>
                          <TableHead className="text-right bg-indigo-50/40 dark:bg-indigo-950/20 text-xs font-semibold print:bg-transparent">DA</TableHead>
                          {activeCols.hra && <TableHead className="text-right bg-indigo-50/40 dark:bg-indigo-950/20 text-xs font-semibold print:bg-transparent">HRA</TableHead>}
                          {activeCols.npa && <TableHead className="text-right bg-indigo-50/40 dark:bg-indigo-950/20 text-xs font-semibold print:bg-transparent">NPA</TableHead>}
                          {activeCols.ta && <TableHead className="text-right bg-indigo-50/40 dark:bg-indigo-950/20 text-xs font-semibold print:bg-transparent">TA</TableHead>}
                          {activeCols.other && <TableHead className="text-right bg-indigo-50/40 dark:bg-indigo-950/20 text-xs font-semibold print:bg-transparent">Other</TableHead>}
                          <TableHead className="text-right font-bold border-r total-col bg-indigo-100/50 dark:bg-indigo-900/30 text-indigo-950 dark:text-indigo-100 print:bg-transparent print:text-black">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {statement.rows.map((row, idx) => (
                          <TableRow key={`${row.month}-${idx}`} className="hover:bg-muted/40 transition-colors">
                            <TableCell className="font-medium border-r month-col">{row.month.replace(/(\s\d{2})\d{2}$/, '$1')}</TableCell>
                            
                            {/* Drawn Cells */}
                            <TableCell className="p-0 text-right">
                              <input 
                                type="text" 
                                value={row.drawn.basicDisplay ?? String(row.drawn.basic)} 
                                onChange={(e) => handleBasicEdit(statement.rows.indexOf(row), 'drawn', e.target.value)} 
                                title={row.drawn.dp ? `Basic Pay: ₹${row.drawn.basic - row.drawn.dp} + DP: ₹${row.drawn.dp} = ₹${row.drawn.basic}` : undefined}
                                className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-1.5 sm:px-2 print:px-0 print:py-0 print:bg-transparent tabular-nums font-medium" 
                              />
                            </TableCell>
                            <TableCell className="p-0 text-right"><input type="number" value={row.drawn.da} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'drawn', 'da', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>
                            {activeCols.hra && <TableCell className="p-0 text-right"><input type="number" value={row.drawn.hra} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'drawn', 'hra', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            {activeCols.npa && <TableCell className="p-0 text-right"><input type="number" value={row.drawn.npa} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'drawn', 'npa', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            {activeCols.ta && <TableCell className="p-0 text-right"><input type="number" value={row.drawn.ta} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'drawn', 'ta', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            {activeCols.other && <TableCell className="p-0 text-right"><input type="number" value={row.drawn.other} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'drawn', 'other', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            <TableCell className="text-right font-semibold border-r total-col bg-blue-50/30 dark:bg-blue-950/10 print:bg-transparent">{row.drawn.total}</TableCell>

                            {/* Due Cells */}
                            <TableCell className="p-0 text-right">
                              <input 
                                type="text" 
                                value={row.due.basicDisplay ?? String(row.due.basic)} 
                                onChange={(e) => handleBasicEdit(statement.rows.indexOf(row), 'due', e.target.value)} 
                                title={row.due.dp ? `Basic Pay: ₹${row.due.basic - row.due.dp} + DP: ₹${row.due.dp} = ₹${row.due.basic}` : undefined}
                                className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-1.5 sm:px-2 print:px-0 print:py-0 print:bg-transparent tabular-nums font-medium" 
                              />
                            </TableCell>
                            <TableCell className="p-0 text-right"><input type="number" value={row.due.da} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'due', 'da', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>
                            {activeCols.hra && <TableCell className="p-0 text-right"><input type="number" value={row.due.hra} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'due', 'hra', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            {activeCols.npa && <TableCell className="p-0 text-right"><input type="number" value={row.due.npa} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'due', 'npa', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            {activeCols.ta && <TableCell className="p-0 text-right"><input type="number" value={row.due.ta} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'due', 'ta', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            {activeCols.other && <TableCell className="p-0 text-right"><input type="number" value={row.due.other} onChange={(e) => handleRowEdit(statement.rows.indexOf(row), 'due', 'other', parseInt(e.target.value) || 0)} className="w-full text-right bg-transparent outline-none focus:bg-white dark:focus:bg-slate-900 h-full py-2 px-4 print:px-0 print:py-0 print:bg-transparent hide-arrows tabular-nums" style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }} /></TableCell>}
                            <TableCell className="text-right font-semibold border-r total-col bg-indigo-50/30 dark:bg-indigo-950/10 print:bg-transparent">{row.due.total}</TableCell>

                            <TableCell className="text-right font-bold diff-col text-emerald-700 dark:text-emerald-400 bg-emerald-50/20 dark:bg-emerald-950/10 print:text-black print:bg-transparent">{row.difference}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <UiTableFooter>
                        <TableRow className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t-2 border-slate-300 dark:border-slate-600 print:bg-transparent">
                          <TableCell className="border-r month-col font-bold">Total</TableCell>
                          <TableCell colSpan={subColsCount - 1}></TableCell>
                          <TableCell className="text-right border-r total-col font-bold text-blue-900 dark:text-blue-200 print:text-black">{statement.totals.drawn.total}</TableCell>
                          <TableCell colSpan={subColsCount - 1}></TableCell>
                          <TableCell className="text-right border-r total-col font-bold text-indigo-900 dark:text-indigo-200 print:text-black">{statement.totals.due.total}</TableCell>
                          <TableCell className="text-right diff-col font-bold text-emerald-700 dark:text-emerald-300 print:text-black">{statement.totals.difference}</TableCell>
                        </TableRow>
                      </UiTableFooter>
                    </Table>
                  </div>
                  {statement.periods && statement.periods.some(p => p.formData.remark) ? (
                    <div className="mt-2 print:mt-1 mb-2 text-sm font-medium w-full text-left print:text-black break-words">
                      <span className="font-bold">Remark:</span> {statement.periods.filter(p => p.formData.remark).map(p => p.formData.remark).join(" & ")}
                    </div>
                  ) : statement.employeeInfo.remark ? (
                    <div className="mt-2 print:mt-1 mb-2 text-sm font-medium w-full text-left print:text-black break-words">
                      <span className="font-bold">Remark:</span> {statement.employeeInfo.remark}
                    </div>
                  ) : null}
                  <div className="pt-6 print:pt-3 text-sm signature-section">
                    {/* Financial Year Breakup */}
                    {statement.rows.length > 0 && (
                      <div className="mb-6 w-full print:w-full text-xs">
                        <div className="font-bold pb-2 mb-2 w-max pr-4">
                          {statement.totals.difference < 0 
                            ? "Financial Year Breakup (Recovery / Difference)" 
                            : "Financial Year Breakup (Difference)"}
                        </div>
                        {(() => {
                          const breakdown: Record<string, number> = {};
                          statement.rows.forEach(row => {
                            const [month, yearStr] = row.month.split(' ');
                            const year = parseInt(yearStr, 10);
                            const isBeforeApril = ['Jan', 'Feb', 'Mar'].includes(month);
                            const fy = isBeforeApril 
                              ? `${year - 1}-${year.toString().slice(-2)}` 
                              : `${year}-${(year + 1).toString().slice(-2)}`;
                            breakdown[fy] = (breakdown[fy] || 0) + row.difference;
                          });
                          const entries = Object.entries(breakdown);
                          const chunkedRows = [];
                          for (let i = 0; i < entries.length; i += 3) {
                            chunkedRows.push(entries.slice(i, i + 3));
                          }
                          // Month-wise split: positive differences are arrear, negative are recovery
                          let arrearTotal = 0, recoveryTotal = 0;
                          statement.rows.forEach(row => {
                            if (row.difference > 0) arrearTotal += row.difference;
                            else if (row.difference < 0) recoveryTotal += Math.abs(row.difference);
                          });
                          const netAmount = arrearTotal - recoveryTotal;
                          const fmtRs = (n: number) => `Rs. ${n.toLocaleString('en-IN')}/-`;
                          const headCls = "font-bold border-r border-black text-center py-1 h-8 text-slate-700 dark:text-slate-200 print:text-black";
                          const fyValCls = (v: number | undefined) =>
                            `text-right py-1 h-8 pr-4 font-semibold tabular-nums ${v !== undefined && v < 0 ? 'text-rose-600 dark:text-rose-400' : ''} print:text-black`;
                          return (
                            <>
                            <Table className="border border-black text-xs min-w-full">
                              <TableHeader>
                                <TableRow className="bg-muted/50 border-b border-black">
                                  <TableHead className={headCls}>Financial Year</TableHead>
                                  <TableHead className={headCls}>Difference</TableHead>
                                  <TableHead className={headCls}>Financial Year</TableHead>
                                  <TableHead className={headCls}>Difference</TableHead>
                                  <TableHead className={headCls}>Financial Year</TableHead>
                                  <TableHead className={`${headCls} border-r-0`}>Difference</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {chunkedRows.map((row, idx) => (
                                  <TableRow key={idx} className="border-b border-black hover:bg-transparent">
                                    <TableCell className="border-r border-black text-center py-1 h-8">{row[0] ? `FY ${row[0][0]}` : ''}</TableCell>
                                    <TableCell className={`border-r border-black ${fyValCls(row[0]?.[1])}`}>{row[0] ? Number(row[0][1]).toLocaleString('en-IN') : ''}</TableCell>
                                    <TableCell className="border-r border-black text-center py-1 h-8">{row[1] ? `FY ${row[1][0]}` : ''}</TableCell>
                                    <TableCell className={`border-r border-black ${fyValCls(row[1]?.[1])}`}>{row[1] ? Number(row[1][1]).toLocaleString('en-IN') : ''}</TableCell>
                                    <TableCell className="border-r border-black text-center py-1 h-8">{row[2] ? `FY ${row[2][0]}` : ''}</TableCell>
                                    <TableCell className={fyValCls(row[2]?.[1])}>{row[2] ? Number(row[2][1]).toLocaleString('en-IN') : ''}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>

                            {/* Arrear / Recovery abstract — only when some month has a negative difference */}
                            {recoveryTotal > 0 && (
                              <div className="mt-3 flex justify-end break-inside-avoid">
                                <div className="w-64 text-xs tabular-nums">
                                  <div className="flex justify-between py-0.5">
                                    <span>Total Arrear</span>
                                    <span className="font-semibold">{fmtRs(arrearTotal)}</span>
                                  </div>
                                  <div className="flex justify-between py-0.5">
                                    <span>Less: Total Recovery</span>
                                    <span className="font-semibold">(−) {fmtRs(recoveryTotal)}</span>
                                  </div>
                                  <div className="flex justify-between pt-1 mt-0.5 net-rule font-bold">
                                    <span>{netAmount > 0 ? 'Net Arrear' : netAmount < 0 ? 'Net Recovery' : 'Net Amount'}</span>
                                    <span>{fmtRs(Math.abs(netAmount))}</span>
                                  </div>
                                </div>
                              </div>
                            )}
                            </>
                          );
                        })()}
                      </div>
                    )}

                    <div className="signature-block">
                      <div className="mb-4 print:mb-2 font-medium text-sm print:text-xs">
                        {(() => {
                          const empName = statement.employeeInfo?.employeeName || "Employee";
                          const empId = statement.employeeInfo?.employeeId ? ` (ID: ${statement.employeeInfo.employeeId})` : '';
                          const desig = statement.employeeInfo?.designation ? `, ${statement.employeeInfo.designation}` : '';
                          const deptRaw = statement.employeeInfo?.department?.trim();
                          const dept = deptRaw 
                            ? (/^dept(\.?|\s+of)/i.test(deptRaw) || /^department(\.?|\s+of)/i.test(deptRaw) ? `, ${deptRaw}` : `, Department of ${deptRaw}`)
                            : '';
                          const empFullInfo = `${empName}${empId}${desig}${dept}`;

                          if (statement.totals.difference > 0) {
                            return (
                              <>
                                Passed for payment of Rs. {statement.totals.difference.toLocaleString('en-IN')}/- (Rupees {numberToWords(statement.totals.difference)}) in respect of {empFullInfo}.
                              </>
                            );
                          } else if (statement.totals.difference < 0) {
                            return (
                              <>
                                Passed for recovery of Rs. {Math.abs(statement.totals.difference).toLocaleString('en-IN')}/- (Rupees {numberToWords(Math.abs(statement.totals.difference))}) from {empFullInfo}.
                              </>
                            );
                          } else {
                            return (
                              <>
                                Passed for Nil Arrear in respect of {empFullInfo}.
                              </>
                            );
                          }
                        })()}
                      </div>
                      <div className="flex justify-between items-start mt-4">
                        <div className="pt-6 print:pt-4 flex flex-col">
                          <span>Date:</span>
                          <span>{format(new Date(), "dd/MM/yyyy")}</span>
                        </div>
                        <div className="flex flex-col w-full max-w-2xl mx-auto gap-12 print:gap-16">
                          <div className="grid grid-cols-3 gap-8 text-center">
                            <div className="pt-6 print:pt-4">Dealing Assistant</div>
                            <div className="pt-6 print:pt-4">Section Officer</div>
                            <div className="pt-6 print:pt-4">Assistant Finance Officer (Salary)</div>
                          </div>
                          {Math.abs(statement.totals.difference) > 50000 && (
                            <div className="text-center">
                              Joint Finance Officer (Salary)
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <div className="page-footer"></div>
              {(() => {
                const preparedByName = (statement as any)?.userName || user?.displayName || user?.email || "";
                if (!preparedByName) return null;
                return (
                  <style dangerouslySetInnerHTML={{
                    __html: `
                      @page {
                        @bottom-left {
                          content: "Prepared by : ${preparedByName.replace(/"/g, '\\"')}";
                          font-size: 9pt;
                          color: #333;
                          font-family: inherit;
                        }
                      }
                    `
                  }} />
                );
              })()}
            </div>
          </div>
        )}
      </main>
    </div>
    </>
  );
}
