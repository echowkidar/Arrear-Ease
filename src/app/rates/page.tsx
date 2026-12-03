
"use client";

import * as React from "react";
import Link from "next/link";
import {
  Trash2,
  PlusCircle,
  CalendarDays,
  ArrowLeft,
  Save,
  Lock,
  CreditCard,
  Smartphone,
  Sparkles,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import isEqual from "lodash.isequal";

import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Rate, SixthCpcConfig, FifthCpcConfig, useRates } from "@/context/rates-context";
import { useToast } from "@/hooks/use-toast";
import { cpcData } from "@/lib/cpc-data";
import { ThemeToggle } from "@/components/theme-toggle";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";

import { HRA_CITY_CLASSES, TA_CITY_TYPES, FIFTH_CPC_CITY_CLASSES, DEFAULT_5TH_HRA_BY_CLASS } from "@/lib/city-class";

export const dynamic = 'force-dynamic';

const allPayLevels = [
    ...cpcData['5th'].payLevels.map(pl => ({ key: `5th-${pl.level}`, value: pl.level, label: `5th CPC: ${pl.scale}` })),
    ...cpcData['6th'].payLevels.map(pl => ({ key: `6th-${pl.level}`, value: pl.level, label: pl.gradePay ? `6th CPC: GP ${pl.gradePay} (${pl.payBand})` : `6th CPC: ${pl.level === "AL-15" ? "AL-15 HAG" : pl.level} (${pl.payBand})`})),
    ...cpcData['7th'].payLevels.map(pl => ({ key: `7th-${pl.level}`, value: pl.level, label: `7th CPC: Level ${pl.level}`}))
];


const DateInput = ({ value, onChange, label = "Pick a date" }: { value: Date | undefined; onChange: (date?: Date) => void; label?: string; }) => {
    const [dateValue, setDateValue] = React.useState(value);
    const [open, setOpen] = React.useState(false);

    React.useEffect(() => {
        setDateValue(value);
    }, [value]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button type="button" variant={"outline"} className={cn("w-full md:w-[240px] pl-3 text-left font-normal", !dateValue && "text-muted-foreground")}>
                    {dateValue ? format(new Date(dateValue), "PPP") : <span>{label}</span>}
                    <CalendarDays className="ml-auto h-4 w-4 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateValue ? new Date(dateValue) : undefined} onSelect={(d) => { if (d) { onChange(d); } setOpen(false); }} captionLayout="dropdown-buttons" fromYear={1990} toYear={2050} defaultMonth={dateValue ? new Date(dateValue) : undefined} />
            </PopoverContent>
        </Popover>
    );
};

const RateTable = ({ 
    title, 
    description, 
    withBasicRange, 
    withDateRange = true,
    withFromDateOnly,
    fromDateLabel,
    withDaRateRange,
    isAmount, 
    withPayLevelRange, 
    withMinAmount, 
    cityClassOptions,
    initialRates, 
    setGlobalRates 
}: { 
    title: string, 
    description?: string, 
    withBasicRange?: boolean, 
    withDateRange?: boolean,
    withFromDateOnly?: boolean,
    fromDateLabel?: string,
    withDaRateRange?: boolean,
    isAmount?: boolean, 
    withPayLevelRange?: boolean, 
    withMinAmount?: boolean, 
    cityClassOptions?: { value: string; label: string }[],
    initialRates: Rate[], 
    setGlobalRates: React.Dispatch<React.SetStateAction<Rate[]>> 
}) => {
    const { toast } = useToast();
    const [localRates, setLocalRates] = React.useState<Rate[]>(initialRates);

    React.useEffect(() => {
        setLocalRates(initialRates);
    }, [initialRates]);

    const isModified = !isEqual(initialRates, localRates);

    const handleSaveChanges = () => {
        const isValidNumeric = (val: any) => val !== null && val !== '' && !isNaN(parseFloat(val));

        const validRates = localRates.filter(r => isValidNumeric(r.rate))
            .map(r => ({
                ...r,
                toDate: (!withDateRange || withFromDateOnly) ? undefined : r.toDate,
                rate: parseFloat(r.rate as any),
                basicFrom: isValidNumeric(r.basicFrom) ? parseFloat(r.basicFrom as any) : '',
                basicTo: isValidNumeric(r.basicTo) ? parseFloat(r.basicTo as any) : '',
                daRateFrom: isValidNumeric(r.daRateFrom) ? parseFloat(r.daRateFrom as any) : '',
                daRateTo: isValidNumeric(r.daRateTo) ? parseFloat(r.daRateTo as any) : '',
                payLevelFrom: r.payLevelFrom ?? '',
                payLevelTo: r.payLevelTo ?? '',
                minAmount: isValidNumeric(r.minAmount) ? parseFloat(r.minAmount as any) : '',
            }));
        
        if (validRates.length < localRates.length) {
            toast({
                variant: 'destructive',
                title: "Invalid Rows",
                description: "Some rows were not saved because they had an empty or invalid rate. Please complete all rows before saving.",
            });
        }

        setGlobalRates(validRates);
        toast({
            title: "Rates Saved",
            description: `${title} have been updated successfully.`,
        });
    };
    
    const append = () => {
        const newRate: Rate = { 
            id: crypto.randomUUID(), 
            fromDate: new Date(), 
            toDate: new Date(), 
            rate: '', 
            basicFrom: '', 
            basicTo: '', 
            daRateFrom: '',
            daRateTo: '',
            payLevelFrom: '', 
            payLevelTo: '', 
            minAmount: '',
            ...(cityClassOptions ? { cityClass: cityClassOptions[0].value } : {}),
        };
        setLocalRates(prev => [...prev, newRate]);
    }

    const remove = (id: string) => {
        setLocalRates(prev => prev.filter(r => r.id !== id));
    }

    const updateRate = (id: string, field: keyof Rate, value: any) => {
        setLocalRates(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
    }

    const handleDateChange = (id: string, field: 'fromDate' | 'toDate', date?: Date) => {
        if (date) {
            updateRate(id, field, date);
        }
    };

    const handleInputChange = (id: string, field: keyof Rate, e: React.ChangeEvent<HTMLInputElement>) => {
        updateRate(id, field, e.target.value);
    };

    const handleBlur = (id: string, field: 'rate' | 'basicFrom' | 'basicTo' | 'daRateFrom' | 'daRateTo' | 'minAmount') => {
        const rate = localRates.find(r => r.id === id);
        if (rate && typeof rate[field] === 'string') {
            const numericValue = parseFloat(rate[field] as string);
            const finalValue = isNaN(numericValue) ? '' : numericValue;
            updateRate(id, field, finalValue);
        }
    };

    const handleSelectChange = (id: string, field: 'payLevelFrom' | 'payLevelTo', value: string) => {
        updateRate(id, field, value);
    };

    const PayLevelSelect = ({ field, value, onChange }: { field: 'payLevelFrom' | 'payLevelTo', value: string | number | undefined, onChange: (value: string) => void }) => (
        <Select onValueChange={onChange} value={value as string ?? ''}>
            <SelectTrigger>
                <SelectValue placeholder="Select Level" />
            </SelectTrigger>
            <SelectContent>
                {allPayLevels.map(level => (
                    <SelectItem key={level.key} value={level.value}>{level.label}</SelectItem>
                ))}
            </SelectContent>
        </Select>
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                  <div>
                    <CardTitle>{title}</CardTitle>
                    {description && <CardDescription className="mt-1">{description}</CardDescription>}
                  </div>
                  <Button type="button" size="sm" onClick={append}>
                      <PlusCircle className="mr-2"/> Add Row
                  </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {cityClassOptions && <TableHead>City Class</TableHead>}
                                {withDateRange && !withFromDateOnly && <><TableHead>From Date</TableHead><TableHead>To Date</TableHead></>}
                                {withFromDateOnly && <TableHead>{fromDateLabel || 'From Date'}</TableHead>}
                                {withDaRateRange && <><TableHead>DA Rate From (%)</TableHead><TableHead>DA Rate To (%)</TableHead></>}
                                {withBasicRange && <><TableHead>Basic From</TableHead><TableHead>Basic To</TableHead></>}
                                {withPayLevelRange && <><TableHead>From Pay Level</TableHead><TableHead>To Pay Level</TableHead></>}
                                <TableHead>{isAmount ? 'Amount' : 'Rate (%)'}</TableHead>
                                {withMinAmount && <TableHead>Min. HRA Amount</TableHead>}
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {localRates.map((field) => (
                                <TableRow key={field.id}>
                                    {cityClassOptions && (
                                      <TableCell className="min-w-[200px]">
                                        <Select value={String(field.cityClass || cityClassOptions[0].value)} onValueChange={(v) => updateRate(field.id, 'cityClass', v)}>
                                          <SelectTrigger><SelectValue /></SelectTrigger>
                                          <SelectContent>
                                            {cityClassOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                                          </SelectContent>
                                        </Select>
                                      </TableCell>
                                    )}
                                    {withDateRange && !withFromDateOnly && <>
                                      <TableCell className="min-w-[160px]">
                                          <DateInput 
                                            value={field.fromDate} 
                                            onChange={(date) => handleDateChange(field.id, 'fromDate', date)}
                                          />
                                      </TableCell>
                                      <TableCell className="min-w-[160px]">
                                         <DateInput 
                                            value={field.toDate} 
                                            onChange={(date) => handleDateChange(field.id, 'toDate', date)}
                                          />
                                      </TableCell>
                                    </>}
                                    {withFromDateOnly &&
                                      <TableCell className="min-w-[160px]">
                                          <DateInput 
                                            value={field.fromDate} 
                                            onChange={(date) => handleDateChange(field.id, 'fromDate', date)}
                                            label={fromDateLabel || 'Pick a date'}
                                          />
                                      </TableCell>
                                    }
                                    {withDaRateRange && <>
                                      <TableCell className="min-w-[120px]"><Input type="number" value={field.daRateFrom ?? ''} onChange={e => handleInputChange(field.id, 'daRateFrom', e)} onBlur={() => handleBlur(field.id, 'daRateFrom')}/></TableCell>
                                      <TableCell className="min-w-[120px]"><Input type="number" value={field.daRateTo ?? ''} onChange={e => handleInputChange(field.id, 'daRateTo', e)} onBlur={() => handleBlur(field.id, 'daRateTo')}/></TableCell>
                                    </>}
                                    {withBasicRange && <>
                                        <TableCell className="min-w-[120px]"><Input type="number" value={field.basicFrom ?? ''} onChange={e => handleInputChange(field.id, 'basicFrom', e)} onBlur={() => handleBlur(field.id, 'basicFrom')}/></TableCell>
                                        <TableCell className="min-w-[120px]"><Input type="number" value={field.basicTo ?? ''} onChange={e => handleInputChange(field.id, 'basicTo', e)} onBlur={() => handleBlur(field.id, 'basicTo')}/></TableCell>
                                    </>}
                                    {withPayLevelRange && <>
                                        <TableCell className="min-w-[200px]">
                                            <PayLevelSelect field="payLevelFrom" value={field.payLevelFrom} onChange={(value) => handleSelectChange(field.id, 'payLevelFrom', value)} />
                                        </TableCell>
                                        <TableCell className="min-w-[200px]">
                                            <PayLevelSelect field="payLevelTo" value={field.payLevelTo} onChange={(value) => handleSelectChange(field.id, 'payLevelTo', value)} />
                                        </TableCell>
                                    </>}
                                    <TableCell className="min-w-[120px]">
                                        <Input type="number" value={field.rate ?? ''} onChange={e => handleInputChange(field.id, 'rate', e)} onBlur={() => handleBlur(field.id, 'rate')}/>
                                    </TableCell>
                                    {withMinAmount && <TableCell className="min-w-[120px]"><Input type="number" value={field.minAmount ?? ''} onChange={e => handleInputChange(field.id, 'minAmount', e)} onBlur={() => handleBlur(field.id, 'minAmount')}/></TableCell>}
                                    <TableCell className="text-right">
                                        <Button type="button" variant="destructive" size="icon" onClick={() => remove(field.id)}>
                                            <Trash2 />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {localRates.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center text-muted-foreground py-4">
                                        No rates defined. Click 'Add Row' to start.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
            {isModified && (
                <CardFooter className="flex justify-end border-t pt-6">
                    <Button onClick={handleSaveChanges}>
                        <Save className="mr-2 h-4 w-4" /> Save Changes
                    </Button>
                </CardFooter>
            )}
        </Card>
    )
}

// ─── 6th CPC Fixed Rates Card ────────────────────────────────────────────────
const SixthCpcFixedRates = ({
    config,
    setConfig,
}: {
    config: SixthCpcConfig;
    setConfig: React.Dispatch<React.SetStateAction<SixthCpcConfig>>;
}) => {
    const { toast } = useToast();
    const [local, setLocal] = React.useState<SixthCpcConfig>(config);

    React.useEffect(() => { setLocal(config); }, [config]);

    const isModified = JSON.stringify(local) !== JSON.stringify(config);

    const handleSave = () => {
        setConfig(local);
        toast({ title: "6th CPC Rates Saved", description: "HRA and NPA fixed rates updated." });
    };

    return (
        <Card className="border-2 border-amber-500/30 bg-amber-50/10 dark:bg-amber-950/10">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-amber-600" />
                    6th CPC — Fixed Allowance Rates
                </CardTitle>
                <CardDescription>
                    HRA is calculated on <strong>Basic Pay + NPA</strong>. NPA is on <strong>Basic Pay</strong>.
                    These rates are uniform across all 6th CPC employees.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">HRA Rate (%) by City Class <span className="text-muted-foreground text-xs">— on Basic Pay + NPA, w.e.f. 01.09.2008</span></label>
                        <div className="flex flex-wrap items-center gap-3">
                            {([['hra6thRateX', 'X'], ['hra6thRate', 'Y (Aligarh)'], ['hra6thRateZ', 'Z']] as const).map(([key, lbl]) => (
                                <div key={key} className="flex items-center gap-1.5">
                                    <span className="text-xs text-muted-foreground w-[70px]">{lbl}</span>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={local[key]}
                                        onChange={e => setLocal(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                                        className="max-w-[90px]"
                                    />
                                    <span className="text-muted-foreground font-medium">%</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">NPA Rate (%) <span className="text-muted-foreground text-xs">— on Basic Pay</span></label>
                        <div className="flex items-center gap-2">
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={local.npa6thRate}
                                onChange={e => setLocal(prev => ({ ...prev, npa6thRate: parseFloat(e.target.value) || 0 }))}
                                className="max-w-[140px]"
                            />
                            <span className="text-muted-foreground font-medium">%</span>
                        </div>
                    </div>
                </div>
            </CardContent>
            {isModified && (
                <CardFooter className="flex justify-end border-t pt-6">
                    <Button onClick={handleSave}>
                        <Save className="mr-2 h-4 w-4" /> Save Changes
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
};

// ─── 5th CPC Fixed Rates Card ────────────────────────────────────────────────
const FifthCpcFixedRates = ({
    config,
    setConfig,
}: {
    config: FifthCpcConfig;
    setConfig: React.Dispatch<React.SetStateAction<FifthCpcConfig>>;
}) => {
    const { toast } = useToast();
    const [local, setLocal] = React.useState<FifthCpcConfig>(config);

    React.useEffect(() => { setLocal(config); }, [config]);

    const isModified = JSON.stringify(local) !== JSON.stringify(config);

    const handleSave = () => {
        setConfig(local);
        toast({ title: "5th CPC Rates Saved", description: "HRA, NPA and CCA fixed rates updated." });
    };

    return (
        <Card className="border-2 border-blue-500/30 bg-blue-50/10 dark:bg-blue-950/10">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-blue-600" />
                    5th CPC — Fixed Allowance Rates & Settings
                </CardTitle>
                <CardDescription>
                    HRA (B-2 / Aligarh) is <strong>15%</strong> (on Basic Pay upto 31.03.2004; on <strong>Basic Pay + DP</strong> w.e.f. 01.04.2004). NPA is <strong>25%</strong> (on Basic Pay upto 31.03.2004; on <strong>Basic Pay + DP</strong> w.e.f. 01.04.2004 with ₹29,500 ceiling).
                    Applicable up to 31.12.2005 (1.1.2006 se 6th CPC).
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">HRA Rate (%) — B-2 (Aligarh) <span className="text-muted-foreground text-xs">— on Basic (+ DP from 01.04.2004)</span></label>
                        <div className="flex items-center gap-2">
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={local.hra5thRate}
                                onChange={e => setLocal(prev => ({ ...prev, hra5thRate: parseFloat(e.target.value) || 0 }))}
                                className="max-w-[140px]"
                            />
                            <span className="text-muted-foreground font-medium">%</span>
                        </div>
                        <label className="text-xs font-medium block pt-2">Other city classes</label>
                        <div className="grid grid-cols-2 gap-2">
                            {FIFTH_CPC_CITY_CLASSES.filter(c => c.value !== 'B-2').map(c => (
                                <div key={c.value} className="flex items-center gap-1.5">
                                    <span className="text-xs text-muted-foreground w-[44px]">{c.value === 'UC' ? 'Unclass.' : c.value}</span>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        step="0.5"
                                        value={local.hra5thRateByClass?.[c.value] ?? DEFAULT_5TH_HRA_BY_CLASS[c.value]}
                                        onChange={e => setLocal(prev => ({ ...prev, hra5thRateByClass: { ...prev.hra5thRateByClass, [c.value]: parseFloat(e.target.value) || 0 } }))}
                                        className="max-w-[80px] h-8"
                                    />
                                    <span className="text-muted-foreground text-xs">%</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">NPA Rate (%) <span className="text-muted-foreground text-xs">— on Basic (+ DP from 01.04.2004)</span></label>
                        <div className="flex items-center gap-2">
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={local.npa5thRate}
                                onChange={e => setLocal(prev => ({ ...prev, npa5thRate: parseFloat(e.target.value) || 0 }))}
                                className="max-w-[140px]"
                            />
                            <span className="text-muted-foreground font-medium">%</span>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">City Compensatory Allowance (CCA)</label>
                        <div className="flex items-center gap-3 pt-2">
                            <Switch
                                checked={local.ccaApplicable}
                                onCheckedChange={checked => setLocal(prev => ({ ...prev, ccaApplicable: checked }))}
                            />
                            <span className="text-xs text-muted-foreground">
                                {local.ccaApplicable ? "Enabled (amount by city class; B-2: ₹25/₹35/₹65/₹120)" : "Disabled"}
                            </span>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Merge 50% DP in Basic Pay Column <span className="text-muted-foreground text-xs">— w.e.f. 01.04.2004</span></label>
                        <div className="flex items-center gap-3 pt-2">
                            <Switch
                                checked={local.mergeDpInBasic}
                                onCheckedChange={checked => setLocal(prev => ({ ...prev, mergeDpInBasic: checked }))}
                            />
                            <span className="text-xs text-muted-foreground">
                                {local.mergeDpInBasic ? "Merged in Basic Pay" : "Shown in DA"}
                            </span>
                        </div>
                    </div>
                </div>
            </CardContent>
            {isModified && (
                <CardFooter className="flex justify-end border-t pt-6">
                    <Button onClick={handleSave}>
                        <Save className="mr-2 h-4 w-4" /> Save Changes
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
};

// ─── Merchant UPI & Payment Configuration Card ──────────────────────────────
const LOCALSTORAGE_PAYMENT_CONFIG_KEY = "arrearEase_payment_config";

const MerchantPaymentSettingsCard = () => {
    const [merchantUpiId, setMerchantUpiId] = React.useState("arrearease@upi");
    const [merchantName, setMerchantName] = React.useState("Arrear Ease");
    const [isLoading, setIsLoading] = React.useState(true);
    const [isSaving, setIsSaving] = React.useState(false);
    const { toast } = useToast();

    React.useEffect(() => {
        const loadSettings = async () => {
            // 1. Try loading from localStorage first
            try {
                const local = localStorage.getItem(LOCALSTORAGE_PAYMENT_CONFIG_KEY);
                if (local) {
                    const parsed = JSON.parse(local);
                    if (parsed.merchantUpiId) setMerchantUpiId(parsed.merchantUpiId);
                    if (parsed.merchantName) setMerchantName(parsed.merchantName);
                }
            } catch (e) {
                console.warn("Local payment settings note:", e);
            }

            // 2. Try loading from Firestore configurations collection
            if (db) {
                try {
                    const docSnap = await getDoc(doc(db, "configurations", "payment_settings"));
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        if (data.merchantUpiId) setMerchantUpiId(data.merchantUpiId);
                        if (data.merchantName) setMerchantName(data.merchantName);
                        localStorage.setItem(LOCALSTORAGE_PAYMENT_CONFIG_KEY, JSON.stringify(data));
                    }
                } catch (err) {
                    console.warn("Payment settings load note:", err);
                }
            }
            setIsLoading(false);
        };
        loadSettings();
    }, []);

    const handleSavePaymentSettings = async () => {
        if (!merchantUpiId.trim()) {
            toast({ variant: "destructive", title: "UPI ID Required", description: "Please enter a valid Merchant UPI ID." });
            return;
        }
        setIsSaving(true);
        const configData = {
            merchantUpiId: merchantUpiId.trim(),
            merchantName: merchantName.trim() || "Arrear Ease",
            updatedAt: new Date().toISOString(),
        };

        // Save locally first for 100% reliable persistence
        try {
            localStorage.setItem(LOCALSTORAGE_PAYMENT_CONFIG_KEY, JSON.stringify(configData));
        } catch (e) {
            console.warn("Local storage write error:", e);
        }

        // Save to Firestore configurations collection
        try {
            if (db) {
                await setDoc(doc(db, "configurations", "payment_settings"), configData, { merge: true });
            }
            toast({
                title: "Payment Settings Saved! ✅",
                description: `Receiving UPI ID updated to ${merchantUpiId.trim()}. Users will now scan and pay to this ID.`,
            });
        } catch (err: any) {
            console.error("Firestore payment settings save:", err);
            toast({
                title: "Payment Settings Saved Locally ✅",
                description: `Receiving UPI ID updated to ${merchantUpiId.trim()} in browser storage. (Firestore permission note: ${err.message || 'Check firestore.rules'})`,
            });
        }
        setIsSaving(false);
    };

    return (
        <Card className="border-t-4 border-t-emerald-500 border-border shadow-sm mb-10">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2.5 text-lg font-bold text-emerald-950 dark:text-emerald-100">
                    <span className="p-1.5 rounded-lg bg-emerald-600 text-white shadow-sm shadow-emerald-500/20">
                        <CreditCard className="h-4 w-4" />
                    </span>
                    AI Subscription Merchant UPI Configuration
                </CardTitle>
                <CardDescription>
                    Configure the receiving UPI VPA ID and Merchant Name used across all dynamic QR codes and payment triggers in the app.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">Merchant UPI ID (VPA)</label>
                        <Input
                            placeholder="e.g. arrearease@upi or yourname@okaxis"
                            value={merchantUpiId}
                            onChange={e => setMerchantUpiId(e.target.value)}
                            className="font-mono text-sm"
                            disabled={isLoading}
                        />
                        <p className="text-[11px] text-muted-foreground">All user QR codes and UPI payment links will direct to this ID.</p>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">Merchant / Business Name</label>
                        <Input
                            placeholder="e.g. Arrear Ease"
                            value={merchantName}
                            onChange={e => setMerchantName(e.target.value)}
                            disabled={isLoading}
                        />
                        <p className="text-[11px] text-muted-foreground">Displayed as payee name inside GPay, PhonePe, Paytm, BHIM.</p>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="flex justify-end border-t pt-4">
                <Button onClick={handleSavePaymentSettings} disabled={isSaving || isLoading} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Payment Configuration
                </Button>
            </CardFooter>
        </Card>
    );
};

// ─── Main Protected Page ──────────────────────────────────────────────────────
const ProtectedRatesPage = () => {
    const { 
        daRates, setDaRates, 
        hraRates, setHraRates,
        npaRates, setNpaRates,
        taRates, setTaRates,
        da6thRates, setDa6thRates,
        sixthCpcConfig, setSixthCpcConfig,
        da5thRates, setDa5thRates,
        fifthCpcConfig, setFifthCpcConfig,
    } = useRates();

    return (
        <main className="container mx-auto px-4 py-8 md:py-12">
            <header className="mb-8">
                <div className="flex justify-between items-center">
                    <Button asChild variant="outline">
                        <Link href="/">
                            <ArrowLeft className="mr-2" /> Back to Calculator
                        </Link>
                    </Button>
                    <ThemeToggle />
                </div>
                <h1 className="font-headline text-4xl md:text-5xl font-bold text-primary text-center mt-4">
                    Allowances & Payment Configuration
                </h1>
                <p className="text-muted-foreground mt-2 text-lg text-center">
                    Define allowance rates and configure AI subscription merchant UPI details.
                </p>
            </header>

            {/* ── Merchant UPI Payment Configuration ── */}
            <MerchantPaymentSettingsCard />

            {/* ── 7th CPC Section ── */}
            <div className="mb-4">
                <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-sm font-semibold text-primary px-3 py-1 rounded-full border border-primary/30 bg-primary/5">
                        7th Pay Commission
                    </span>
                    <div className="h-px flex-1 bg-border" />
                </div>
            </div>

            <div className="space-y-8 mb-12">
                <RateTable title="DA Rate Master (7th CPC)" initialRates={daRates} setGlobalRates={setDaRates} />
                <RateTable 
                    title="HRA Rate Master (7th CPC)"
                    description="HRA rates are determined by the city class (X / Y / Z) and the applicable DA rate from an effective date. Y = Aligarh."
                    withDateRange={false}
                    withFromDateOnly
                    fromDateLabel="Effective Date"
                    withDaRateRange
                    withMinAmount 
                    cityClassOptions={HRA_CITY_CLASSES.map(c => ({ value: c.value, label: `${c.value} City` }))}
                    initialRates={hraRates} 
                    setGlobalRates={setHraRates} 
                />
                <RateTable title="NPA Rate Master (7th CPC)" initialRates={npaRates} setGlobalRates={setNpaRates} />
                <RateTable
                    title="TA Master (7th CPC)"
                    description="Define fixed transport allowance amounts. 'Other places' = Aligarh; 'Higher TA city' = cities in the TA order Annexure (Delhi, Mumbai, Lucknow, Kanpur, etc.)."
                    withBasicRange
                    withPayLevelRange
                    isAmount
                    cityClassOptions={[{ value: 'other', label: 'Other places' }, { value: 'higher', label: 'Higher TA city' }]}
                    initialRates={taRates}
                    setGlobalRates={setTaRates}
                />
            </div>

            {/* ── 6th CPC Section ── */}
            <div className="mb-4">
                <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-sm font-semibold text-amber-600 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-50/20 dark:bg-amber-950/20">
                        6th Pay Commission
                    </span>
                    <div className="h-px flex-1 bg-border" />
                </div>
            </div>

            <div className="space-y-8 mb-12">
                <SixthCpcFixedRates config={sixthCpcConfig} setConfig={setSixthCpcConfig} />
                <RateTable
                    title="DA Rate Master (6th CPC)"
                    description="DA rates applicable from 01.01.2006 to 31.12.2015 as per 6th Pay Commission."
                    initialRates={da6thRates}
                    setGlobalRates={setDa6thRates}
                />
            </div>

            {/* ── 5th CPC Section ── */}
            <div className="mb-4">
                <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-sm font-semibold text-blue-600 px-3 py-1 rounded-full border border-blue-500/30 bg-blue-50/20 dark:bg-blue-950/20">
                        5th Pay Commission (Upto 31.12.2005)
                    </span>
                    <div className="h-px flex-1 bg-border" />
                </div>
            </div>

            <div className="space-y-8">
                <FifthCpcFixedRates config={fifthCpcConfig} setConfig={setFifthCpcConfig} />
                <RateTable
                    title="DA Rate Master (5th CPC)"
                    description="DA rates applicable from 01.01.1996 to 31.12.2005 as per 5th Pay Commission schedule."
                    initialRates={da5thRates}
                    setGlobalRates={setDa5thRates}
                />
            </div>
        </main>
    );
};

export default function RatesPage() {
    const { authStatus, loading, user } = useAuth();
    const router = useRouter();

    React.useEffect(() => {
        if (!loading && (authStatus !== 'authenticated' || user?.email !== "amulivealigarh@gmail.com")) {
            router.push('/');
        }
    }, [authStatus, loading, router, user]);

    if (loading || authStatus !== 'authenticated' || user?.email !== "amulivealigarh@gmail.com") {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p>Loading...</p>
            </div>
        );
    }
    
    return <ProtectedRatesPage />;
}

    

    