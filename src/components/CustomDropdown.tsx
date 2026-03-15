import { useState, useRef, useEffect } from "react";
import "./CustomDropdown.css";
import type { UserProfile } from "../services/storageService";

type OptionType = {
  value: string;
  label: string;
};

type DropdownProps = {
  options: OptionType[];
  placeholder?: string;
  onChange?: (value: OptionType) => void;
  userProfile?: UserProfile & { id: string };
};

export default function CustomDropdown({
  options,
  placeholder = "Select...",
  onChange,
  userProfile,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<OptionType | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleSelect = (option: OptionType) => {
    setSelected(option);
    setIsOpen(false);
    onChange?.(option);
  };

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (userProfile) {
      setSelected({ value: userProfile.id, label: userProfile.firstName });
    }
  }, [userProfile]);

  return (
    <div className="dropdown" ref={dropdownRef}>
      <div
        className="dropdown-header"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {selected ? selected.label : placeholder}
        <span className={`arrow ${isOpen ? "open" : ""}`}>▼</span>
      </div>

      {isOpen && (
        <div className="dropdown-list">
          {options.map((option) => (
            <div
              key={option.value}
              className="dropdown-item"
              onClick={() => handleSelect(option)}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
