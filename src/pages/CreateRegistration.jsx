import React, { useState, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import { getAllParents } from "../apis/parent";
import { createRegistration } from "../apis/registration";
import { getTestServices } from "../apis/testAndServices";
import { toast } from "react-toastify";
import {
  MdArrowBack,
  MdCloudUpload,
  MdAdd,
  MdDelete,
  MdCheckBox,
  MdCheckBoxOutlineBlank,
} from "react-icons/md";
import ModernSelect from "../components/ui/ModernSelect";
import MapPicker from "../components/ui/MapPicker";
import PaymentQrField from "../components/ui/PaymentQrField";

const CERT_OPTIONS = [
  "NABL",
  "NABH",
  "ISO",
  "Clinical Health Licence",
  "CMO",
  "Other"
];

const CreateRegistration = () => {
  const { colors } = useTheme();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [parents, setParents] = useState([]);
  const [availableTests, setAvailableTests] = useState([]);

  const [formData, setFormData] = useState({
    parent: "",
    labName: "",
    labLogo: null,
    labBanner: null,
    labType: "Pathology",
    description: "",
    establishmentYear: "",
    registrationNumber: "",
    fullAddress: "",
    areaName: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
    email: "",
    whatsapp: "",
    ownerName: "",
    ownerPhone: "",
    ownerEmail: "",
    selectedTests: [],
    homeCollection: false,
    is24x7: false,
    emergency: false,
    ambulanceService: false,
    openTime: "",
    closeTime: "",
    weeklyOff: "",
    upiId: "",
    paymentQr: null,
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    staffCount: "",
    pathologyDocs: null,
    isGstRegistered: false,
    gstin: "",
    gstCertificate: null,
    certifications: [],
    pricingItems: [],
    status: true,
    password: "",
    latitude: "",
    longitude: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setInitialLoading(true);
        const [parentsRes, testsRes] = await Promise.all([
          getAllParents({ limit: 1000 }),
          getTestServices({ limit: 1000, status: true }),
        ]);
        if (parentsRes.success) setParents(parentsRes.data);
        if (testsRes.success) setAvailableTests(testsRes.data);
      } catch (error) {
        console.error("Failed to fetch data", error);
        toast.error("Failed to load initial data");
      } finally {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === "file") {
      setFormData((prev) => ({ ...prev, [name]: files[0] }));
      return;
    }

    if (type === "checkbox") {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    if (type === "number" || type === "tel") {
      if (value.startsWith("-")) return;
      if (value.length > 0 && value.startsWith("0")) {
         // Allow 0 only if it's not the very first character of a number, 
         // but for pincode/phone we might need special handling
         // For now, let's keep it simple
      }
      if (type === "number" && isNaN(value) && value !== "") return;
    }

    // Pincode Auto-fill Logic
    if (name === "pincode" && value.length === 6) {
      fetch(`https://api.postalpincode.in/pincode/${value}`)
        .then(res => res.json())
        .then(data => {
            if (data[0].Status === "Success") {
                const postOffice = data[0].PostOffice[0];
                setFormData(prev => ({
                    ...prev,
                    city: postOffice.District,
                    state: postOffice.State,
                    areaName: postOffice.Block !== "Not Available" ? postOffice.Block : postOffice.Name,
                    pincode: value
                }));
                toast.success(`Location Identified: ${postOffice.District}, ${postOffice.State}`, {
                  icon: "📍",
                  style: { borderRadius: '10px', background: '#333', color: '#fff' }
                });
            } else {
                toast.error("Invalid Pincode");
            }
        })
        .catch(err => {
            console.error("Pincode API Error:", err);
        });
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleTestToggle = (id) => {
    setFormData((prev) => {
      const isSelected = prev.selectedTests.includes(id);
      
      let newSelectedTests;
      let newPricingItems;

      if (isSelected) {
        newSelectedTests = prev.selectedTests.filter((t) => t !== id);
        newPricingItems = prev.pricingItems.filter((item) => item.test !== id);
      } else {
        newSelectedTests = [...prev.selectedTests, id];
        newPricingItems = [
          ...prev.pricingItems,
          { test: id, price: "", discountPercent: "", discountPrice: "" }
        ];
      }

      return {
        ...prev,
        selectedTests: newSelectedTests,
        pricingItems: newPricingItems,
      };
    });
  };

  const handleCertToggle = (name) => {
    setFormData((prev) => {
      const exists = prev.certifications.find((c) => c.name === name);
      if (exists) {
        return {
          ...prev,
          certifications: prev.certifications.filter((c) => c.name !== name),
        };
      } else {
        return {
          ...prev,
          certifications: [
            ...prev.certifications,
            { name, file: null, customName: "" },
          ],
        };
      }
    });
  };

  const handleCertFileChange = (name, file) => {
    setFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.map((c) =>
        c.name === name ? { ...c, file } : c
      ),
    }));
  };

  const handleOtherCertName = (customName) => {
    setFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.map((c) =>
        c.name === "Other" ? { ...c, customName } : c
      ),
    }));
  };

  const handlePricingChange = (testId, field, value) => {
    if (field === "price" || field === "discountPercent") {
      if (value.startsWith("-")) return;
    }
    
    setFormData((prev) => {
      const newPricing = [...prev.pricingItems];
      const index = newPricing.findIndex(item => item.test === testId);
      if (index === -1) return prev;

      newPricing[index] = { ...newPricing[index], [field]: value };

      // Automatic Calculation
      const price = parseFloat(newPricing[index].price || 0);
      const percent = parseFloat(newPricing[index].discountPercent || 0);

      if (field === "price" || field === "discountPercent") {
          if (price > 0 && percent >= 0) {
              const calculatedFinal = price - (price * percent / 100);
              newPricing[index].discountPrice = calculatedFinal > 0 ? calculatedFinal.toFixed(2) : "0";
          } else if (price > 0 && !percent) {
              newPricing[index].discountPrice = price.toString();
          } else if (!price) {
              newPricing[index].discountPrice = "";
          }
      } else if (field === "discountPrice") {
          newPricing[index].discountPrice = value;
      }

      return { ...prev, pricingItems: newPricing };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.labName || !formData.ownerName || !formData.phone) {
      return toast.error("Required fields: Lab Name, Owner Name, Lab Phone");
    }

    try {
      setLoading(true);
      const data = new FormData();

      const mapping = {
        parent: formData.parent,
        labName: formData.labName,
        labType: formData.labType,
        establishmentYear: formData.establishmentYear,
        registrationNumber: formData.registrationNumber,
        isGstRegistered: formData.isGstRegistered,
        gstin: formData.isGstRegistered && formData.gstin ? formData.gstin.trim().toUpperCase() : "",
        description: formData.description,
        fullAddress: formData.fullAddress,
        areaName: formData.areaName,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        phone: formData.phone,
        email: formData.email,
        whatsapp: formData.whatsapp,
        ownerName: formData.ownerName,
        ownerPhone: formData.ownerPhone,
        ownerEmail: formData.ownerEmail,
        homeCollection: formData.homeCollection,
        is24x7: formData.is24x7,
        emergency: formData.emergency,
        ambulanceService: formData.ambulanceService,
        openTime: formData.openTime,
        closeTime: formData.closeTime,
        weeklyOff: formData.weeklyOff,
        upiId: formData.upiId,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifscCode: formData.ifscCode,
        staffCount: formData.staffCount,
        status: true,
        source: "admin",
        password: formData.password,
        latitude: formData.latitude,
        longitude: formData.longitude,
      };

      Object.keys(mapping).forEach((key) => {
        if (
          mapping[key] !== "" &&
          mapping[key] !== null &&
          mapping[key] !== undefined
        ) {
          data.append(key, mapping[key]);
        }
      });

      if (formData.labLogo) data.append("labLogo", formData.labLogo);
      if (formData.labBanner) data.append("labBanner", formData.labBanner);
      if (formData.paymentQr) data.append("paymentQr", formData.paymentQr);
      if (formData.isGstRegistered && formData.gstCertificate) {
        data.append("gstCertificate", formData.gstCertificate);
        data.append("gstDoc", formData.gstCertificate);
      }
      if (formData.selectedTests.length > 0) {
        data.append("selectedTests", JSON.stringify(formData.selectedTests));
      }

      const testArray = formData.pricingItems
        .filter((item) => item.test && item.price)
        .map((item) => ({
          name: item.test,
          price: item.price,
          discountPrice: item.discountPrice,
          discountPercent: item.discountPercent || "",
        }));
      data.append("test", JSON.stringify(testArray));

      const certData = formData.certifications.map((c) => ({
        name:
          c.name === "Other"
            ? c.customName?.trim() || "Other Document"
            : c.name,
      }));
      data.append("Certification", JSON.stringify(certData));

      formData.certifications.forEach((c) => {
        if (c.file) {
          const finalName =
            c.name === "Other"
              ? c.customName?.trim() || "Other Document"
              : c.name;
          data.append("certificationFiles", c.file);
          data.append("certificationFileNames", finalName);
          if (c.name === "CMO") {
            data.append("cmoCertificate", c.file);
          }
          if (c.name === "Clinical Health Licence") {
            data.append("pathologyDocs", c.file);
          }
        }
      });

      const res = await createRegistration(data);
      if (res.success) {
        toast.success("Laboratory registered successfully");
        navigate("/dashboard/registrations");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to submit registration",
      );
    } finally {
      setLoading(false);
    }
  };

  const groupStyle = `p-5 rounded border mb-6 shadow-sm`;
  const labelStyle = `block text-[11px] font-bold uppercase tracking-wider mb-2 opacity-60`;
  const inputStyle = {
    width: "100%",
    padding: "10px",
    border: `1px solid ${colors.accent}30`,
    borderRadius: "4px",
    fontSize: "14px",
    outline: "none",
    background: colors.background,
    color: colors.text,
  };

  if (initialLoading)
    return (
      <div
        className="p-10 text-center font-bold opacity-50"
        style={{ color: colors.text }}
      >
        Loading Form...
      </div>
    );

  return (
    <div
      className="p-6 w-full mx-auto"
      style={{ backgroundColor: colors.background, color: colors.text }}
    >
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-black/5 rounded-full transition-all"
          >
            <MdArrowBack size={24} />
          </button>
          <h1 className="text-xl font-bold uppercase tracking-tight">
            Add New Laboratory Registration
          </h1>
        </div>
        <button
          form="registration-form"
          type="submit"
          disabled={loading}
          className="px-8 py-3 bg-black text-white font-bold text-xs uppercase tracking-widest rounded transition-all hover:opacity-80 disabled:opacity-50"
        >
          {loading ? "Registering..." : "Complete Registration"}
        </button>
      </div>

      <form id="registration-form" onSubmit={handleSubmit} className="mb-20">
        {/* Parent Selection */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Organization Link
          </h2>
          <div className="w-full">
            <label className={labelStyle}>
              Parent Organization (Select if affiliated with a chain)
            </label>
            <div className="w-full">
              <ModernSelect
                fullWidth
                value={formData.parent}
                onChange={(val) =>
                  setFormData((prev) => ({ ...prev, parent: val }))
                }
                options={[
                  {
                    label: "-- No Parent (Individual Laboratory) --",
                    value: "",
                  },
                  ...parents.map((p) => ({ label: p.name, value: p._id })),
                ]}
              />
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Basic Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="w-full">
              <label className={labelStyle}>Lab Name *</label>
              <input
                type="text"
                name="labName"
                value={formData.labName}
                onChange={handleChange}
                style={inputStyle}
                required
              />
            </div>
            <div className="w-full">
              <label className={labelStyle}>Lab Type</label>
              <div className="w-full">
                <ModernSelect
                  fullWidth
                  value={formData.labType}
                  onChange={(val) =>
                    setFormData((prev) => ({ ...prev, labType: val }))
                  }
                  options={[
                    { label: "Pathology", value: "Pathology" },
                    { label: "Diagnostic Center", value: "Diagnostic Center" },
                    { label: "Radiology", value: "Radiology" },
                  ]}
                />
              </div>
            </div>
            <div className="w-full">
              <label className={labelStyle}>Establishment Year</label>
              <input
                type="number"
                name="establishmentYear"
                value={formData.establishmentYear}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Registration Number *</label>
              <input
                type="text"
                name="registrationNumber"
                value={formData.registrationNumber}
                onChange={handleChange}
                style={inputStyle}
                required
              />
            </div>
            <div className="md:col-span-3 p-4 rounded border bg-black/[0.02]" style={{ borderColor: colors.accent + "20" }}>
              <div 
                className="flex items-center gap-2 cursor-pointer select-none mb-3"
                onClick={() => setFormData(prev => ({ 
                  ...prev, 
                  isGstRegistered: !prev.isGstRegistered,
                  gstin: !prev.isGstRegistered ? prev.gstin : "",
                  gstCertificate: !prev.isGstRegistered ? prev.gstCertificate : null,
                }))}
              >
                <div className="text-xl">
                  {formData.isGstRegistered ? <MdCheckBox className="text-blue-600" /> : <MdCheckBoxOutlineBlank />}
                </div>
                <span className="text-xs font-bold uppercase tracking-tight">
                  GST Registered Laboratory
                </span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded ml-2 ${formData.isGstRegistered ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {formData.isGstRegistered ? "GST Registered (ON)" : "Non-GST Lab (OFF)"}
                </span>
              </div>

              {formData.isGstRegistered && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-black/10">
                  <div>
                    <label className={labelStyle}>GSTIN Number *</label>
                    <input
                      type="text"
                      name="gstin"
                      value={formData.gstin}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          gstin: e.target.value.toUpperCase(),
                        }))
                      }
                      style={inputStyle}
                      placeholder="e.g. 22AAAAA0000A1Z5"
                      required
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Upload GST Certificate / Document</label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setFormData(prev => ({ ...prev, gstCertificate: e.target.files[0] }))}
                      className="text-xs block w-full file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-[10px] file:font-bold file:bg-black/10 hover:file:bg-black/20 file:cursor-pointer"
                    />
                    {formData.gstCertificate && (
                      <div className="text-[10px] text-green-700 flex items-center justify-between mt-1 font-semibold bg-green-50 p-1.5 rounded border border-green-200">
                        <span>✓ {formData.gstCertificate.name} ({(formData.gstCertificate.size / 1024).toFixed(1)} KB)</span>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, gstCertificate: null }))}
                          className="text-red-500 text-xs font-bold hover:text-red-700 ml-2"
                        >
                          ✕ Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {/* <div>
              <label className={labelStyle}>Staff Count (Professional)</label>
              <input
                type="number"
                name="staffCount"
                value={formData.staffCount}
                onChange={handleChange}
                style={inputStyle}
              />
            </div> */}
            <div className="md:col-span-3">
              <label className={labelStyle}>Description / Bio</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                style={{ ...inputStyle, minHeight: "80px" }}
              />
            </div>
          </div>
        </div>

        {/* Media */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Logo & Banner
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              className="border border-dashed p-4 rounded text-center"
              style={{ borderColor: colors.accent + "30" }}
            >
              <label className={labelStyle}>Lab Logo</label>
              <input
                type="file"
                name="labLogo"
                onChange={handleChange}
                className="hidden"
                id="logo-input"
              />
              <label
                htmlFor="logo-input"
                className="cursor-pointer flex flex-col items-center gap-2"
              >
                <MdCloudUpload size={24} className="opacity-40" />
                <span className="text-[10px] font-bold">
                  {formData.labLogo
                    ? formData.labLogo.name
                    : "Choose Logo File"}
                </span>
              </label>
            </div>
            <div
              className="border border-dashed p-4 rounded text-center"
              style={{ borderColor: colors.accent + "30" }}
            >
              <label className={labelStyle}>Lab Banner</label>
              <input
                type="file"
                name="labBanner"
                onChange={handleChange}
                className="hidden"
                id="banner-input"
              />
              <label
                htmlFor="banner-input"
                className="cursor-pointer flex flex-col items-center gap-2"
              >
                <MdCloudUpload size={24} className="opacity-40" />
                <span className="text-[10px] font-bold">
                  {formData.labBanner
                    ? formData.labBanner.name
                    : "Choose Banner File"}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Contact Details */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Contact Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelStyle}>Primary Phone *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label className={labelStyle}>Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>WhatsApp Number</label>
              <input
                type="tel"
                name="whatsapp"
                value={formData.whatsapp}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Account Password</label>
              <input
                type="text"
                name="password"
                value={formData.password}
                onChange={handleChange}
                style={inputStyle}
                placeholder="Account Password"
              />
            </div>
          </div>
        </div>

        {/* Owner Details */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Owner Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelStyle}>Owner Name *</label>
              <input
                type="text"
                name="ownerName"
                value={formData.ownerName}
                onChange={handleChange}
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label className={labelStyle}>Owner Phone</label>
              <input
                type="tel"
                name="ownerPhone"
                value={formData.ownerPhone}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Owner Email</label>
              <input
                type="email"
                name="ownerEmail"
                value={formData.ownerEmail}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* Address */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Location / Address
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className={labelStyle}>Pincode *</label>
              <input
                type="tel"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                style={{ ...inputStyle, border: `2px solid ${colors.accent}40`, background: colors.accent + '05' }}
                placeholder="Enter 6-digit Pincode"
                required
              />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <label className={labelStyle}>Full Address</label>
              <input
                type="text"
                name="fullAddress"
                value={formData.fullAddress}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Area Name</label>
              <input
                type="text"
                name="areaName"
                value={formData.areaName}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>City</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>State</label>
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div className="mt-8 border-t pt-8">
             <h2 className="text-xs font-black uppercase mb-4 opacity-80">
                Fix Exact Laboratory Location (Google Map)
             </h2>
             <MapPicker 
                lat={formData.latitude}
                lng={formData.longitude}
                onLocationSelect={(loc) => {
                   setFormData(prev => ({
                      ...prev,
                      latitude: loc.lat,
                      longitude: loc.lng,
                      // Sync address to fullAddress field
                      fullAddress: loc.address || prev.fullAddress
                   }));
                }}
             />
             <p className="text-[10px] mt-2 opacity-40 font-bold uppercase italic">
                * Coordinates are automatically captured from the map selection
             </p>
          </div>
        </div>

        {/* Services & Tests */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Tests & Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div
              onClick={() =>
                setFormData((p) => ({
                  ...p,
                  homeCollection: !p.homeCollection,
                }))
              }
              className={`flex items-center gap-3 p-4 border rounded cursor-pointer transition-all ${formData.homeCollection ? "bg-black/5 border-black/40" : "bg-transparent border-black/10 hover:border-black/20"}`}
            >
              <div className="text-xl">
                {formData.homeCollection ? (
                  <MdCheckBox />
                ) : (
                  <MdCheckBoxOutlineBlank />
                )}
              </div>
              <span className="text-[11px] font-bold uppercase tracking-tight opacity-80">
                HOME COLLECTION
              </span>
            </div>
            <div
              onClick={() => setFormData((p) => ({ ...p, is24x7: !p.is24x7 }))}
              className={`flex items-center gap-3 p-4 border rounded cursor-pointer transition-all ${formData.is24x7 ? "bg-black/5 border-black/40" : "bg-transparent border-black/10 hover:border-black/20"}`}
            >
              <div className="text-xl">
                {formData.is24x7 ? <MdCheckBox /> : <MdCheckBoxOutlineBlank />}
              </div>
              <span className="text-[11px] font-bold uppercase tracking-tight opacity-80">
                24X7 OPEN
              </span>
            </div>
            <div
              onClick={() =>
                setFormData((p) => ({ ...p, emergency: !p.emergency }))
              }
              className={`flex items-center gap-3 p-4 border rounded cursor-pointer transition-all ${formData.emergency ? "bg-black/5 border-black/40" : "bg-transparent border-black/10 hover:border-black/20"}`}
            >
              <div className="text-xl">
                {formData.emergency ? (
                  <MdCheckBox />
                ) : (
                  <MdCheckBoxOutlineBlank />
                )}
              </div>
              <span className="text-[11px] font-bold uppercase tracking-tight opacity-80">
                EMERGENCY SERVICE
              </span>
            </div>
            <div
              onClick={() =>
                setFormData((p) => ({
                  ...p,
                  ambulanceService: !p.ambulanceService,
                }))
              }
              className={`flex items-center gap-3 p-4 border rounded cursor-pointer transition-all ${formData.ambulanceService ? "bg-black/5 border-black/40" : "bg-transparent border-black/10 hover:border-black/20"}`}
            >
              <div className="text-xl">
                {formData.ambulanceService ? (
                  <MdCheckBox />
                ) : (
                  <MdCheckBoxOutlineBlank />
                )}
              </div>
              <span className="text-[11px] font-bold uppercase tracking-tight opacity-80">
                AMBULANCE SERVICE
              </span>
            </div>
          </div>

          <label className={labelStyle}>Choose Available Tests</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableTests.map((test) => {
              const isSelected = formData.selectedTests.includes(test._id);
              const pricingInfo = formData.pricingItems.find(p => p.test === test._id) || {};

              return (
                <div
                  key={test._id}
                  className={`flex flex-col p-4 border rounded transition-all ${isSelected ? "bg-black/5 border-black/40" : "bg-transparent border-black/10 hover:border-black/20"}`}
                >
                  <div 
                     onClick={() => handleTestToggle(test._id)} 
                     className="flex items-center gap-3 cursor-pointer"
                  >
                    <div className="text-xl">
                      {isSelected ? (
                        <MdCheckBox />
                      ) : (
                        <MdCheckBoxOutlineBlank />
                      )}
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-tight opacity-80">
                      {test.title}
                    </span>
                  </div>
                  
                  {isSelected && (
                    <div className="mt-4 pt-4 border-t border-black/10 grid grid-cols-3 gap-2" onClick={e => e.stopPropagation()}>
                       <div>
                         <label className="block text-[9px] font-bold uppercase mb-1 opacity-60">Price (₹)</label>
                         <input
                            type="number"
                            value={pricingInfo.price || ""}
                            onChange={(e) => handlePricingChange(test._id, "price", e.target.value)}
                            className="w-full p-2 border rounded text-xs outline-none bg-white"
                            placeholder="MRP"
                         />
                       </div>
                       <div>
                         <label className="block text-[9px] font-bold uppercase mb-1 opacity-60">Discount (%)</label>
                         <input
                            type="number"
                            value={pricingInfo.discountPercent || ""}
                            onChange={(e) => handlePricingChange(test._id, "discountPercent", e.target.value)}
                            className="w-full p-2 border rounded text-xs outline-none bg-white"
                            placeholder="%"
                         />
                       </div>
                       <div>
                         <label className="block text-[9px] font-bold uppercase mb-1 opacity-60">Final (₹)</label>
                         <input
                            type="number"
                            readOnly
                            value={pricingInfo.discountPrice || ""}
                            onChange={(e) => handlePricingChange(test._id, "discountPrice", e.target.value)}
                            className="w-full p-2 border rounded text-xs outline-none bg-black/5"
                            placeholder="Final"
                         />
                       </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>



        {/* Certifications & Licences (Dynamic Checkbox based) */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <div className="border-b pb-2 mb-4">
            <h2 className="text-xs font-black uppercase opacity-80">
              Certifications & Mandatory Licences
            </h2>
            <p className="text-[10px] opacity-50 mt-0.5">
              Select all accreditations and licences held by the laboratory. Ticking any checkbox enables dynamic document upload.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CERT_OPTIONS.map((certName) => {
              const isSelected = formData.certifications.some(
                (c) => c.name === certName,
              );
              const selectedCert = formData.certifications.find(
                (c) => c.name === certName,
              );

              return (
                <div
                  key={certName}
                  className={`p-4 border rounded transition-all flex flex-col gap-3 ${
                    isSelected
                      ? "bg-black/5 border-black/40"
                      : "border-black/10 opacity-60 hover:opacity-100"
                  }`}
                >
                  <div
                    className="flex items-center gap-3 cursor-pointer select-none"
                    onClick={() => handleCertToggle(certName)}
                  >
                    <div className="text-xl">
                      {isSelected ? (
                        <MdCheckBox className="text-blue-600" />
                      ) : (
                        <MdCheckBoxOutlineBlank />
                      )}
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-tight">
                      {certName}
                    </span>
                  </div>

                  {/* Dynamic File Upload & Custom Name (if Other) when Ticked */}
                  {isSelected && (
                    <div
                      className="mt-2 pl-7 border-l-2 ml-2 space-y-3"
                      style={{ borderColor: colors.accent + "30" }}
                    >
                      {certName === "Other" && (
                        <div>
                          <label className="text-[9px] font-bold uppercase block mb-1 opacity-70">
                            Certificate / Licence Name *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Biomedical Waste Authorization, Fire NOC"
                            value={selectedCert?.customName || ""}
                            onChange={(e) =>
                              handleOtherCertName(e.target.value)
                            }
                            style={inputStyle}
                            className="text-xs py-1.5"
                          />
                        </div>
                      )}

                      <div>
                        <label className="text-[9px] font-bold uppercase block mb-1 opacity-60">
                          Upload Document / Certificate (PDF, JPG, PNG)
                        </label>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          className="text-xs block w-full file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-[10px] file:font-bold file:bg-black/10 hover:file:bg-black/20 file:cursor-pointer"
                          onChange={(e) =>
                            handleCertFileChange(certName, e.target.files[0])
                          }
                        />
                        {selectedCert?.file && (
                          <div className="text-[10px] text-green-700 flex items-center justify-between mt-1 font-semibold bg-green-50 p-1.5 rounded border border-green-200">
                            <span>
                              ✓ {selectedCert.file.name} (
                              {(selectedCert.file.size / 1024).toFixed(1)} KB)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCertFileChange(certName, null)
                              }
                              className="text-red-500 text-xs font-bold hover:text-red-700 ml-2"
                            >
                              ✕ Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Timings */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Store Timings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelStyle}>Opening Time</label>
              <input
                type="time"
                name="openTime"
                value={formData.openTime}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Closing Time</label>
              <input
                type="time"
                name="closeTime"
                value={formData.closeTime}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Weekly Off</label>
              <div className="w-full">
                <ModernSelect
                  fullWidth
                  value={formData.weeklyOff}
                  onChange={(val) =>
                    setFormData((prev) => ({ ...prev, weeklyOff: val }))
                  }
                  options={[
                    { label: "None", value: "" },
                    { label: "Sunday", value: "Sunday" },
                    { label: "Monday", value: "Monday" },
                    { label: "Tuesday", value: "Tuesday" },
                    { label: "Wednesday", value: "Wednesday" },
                    { label: "Thursday", value: "Thursday" },
                    { label: "Friday", value: "Friday" },
                    { label: "Saturday", value: "Saturday" },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Payment Details */}
        <div
          className={groupStyle}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.accent + "20",
          }}
        >
          <h2 className="text-xs font-black uppercase mb-4 border-b pb-2 opacity-80">
            Digital Payment Info
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelStyle}>UPI ID</label>
              <input
                type="text"
                name="upiId"
                value={formData.upiId}
                onChange={handleChange}
                style={inputStyle}
                placeholder="labname@upi"
              />
            </div>
            <div>
              <label className={labelStyle}>Bank Name</label>
              <input
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Account Number</label>
              <input
                type="text"
                name="accountNumber"
                value={formData.accountNumber}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>IFSC Code</label>
              <input
                type="text"
                name="ifscCode"
                value={formData.ifscCode}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <PaymentQrField
              file={formData.paymentQr}
              onChange={(file) => setFormData((prev) => ({ ...prev, paymentQr: file }))}
              onRemove={() => setFormData((prev) => ({ ...prev, paymentQr: null }))}
            />
          </div>
        </div>

        {/* Submit */}
        <div
          className="flex justify-end pt-6 border-t"
          style={{ borderColor: colors.accent + "10" }}
        >
          <button
            type="submit"
            disabled={loading}
            className="px-12 py-4 bg-black text-white font-black text-sm uppercase tracking-[0.2em] rounded shadow-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            {loading ? "PROCESSING..." : "REGISTER LABORATORY"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateRegistration;
