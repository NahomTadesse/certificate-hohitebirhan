import type { CertKind } from "@/components/CertificateView";

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" ");
const clean = (o: Record<string, any>) => {
  Object.keys(o).forEach((k) => (o[k] === undefined || o[k] === null || o[k] === "") && delete o[k]);
  return o;
};

/**
 * Turns the response of POST /api/certificates/manual (the saved certificate) into the record shape the
 * printable certificate (CertificatePaper / CertificateViewDialog) expects, so a manual certificate is
 * shown exactly like a normal one. English spellings travel in `__en` because there is no child record
 * to look them up from.
 */
export const manualToCertificateRecord = (c: any, type: CertKind): any => {
  const first = c.firstName;
  const nameAm = join(c.firstName, c.middleName, c.lastName);
  const nameEn = join(c.firstNameEn, c.middleNameEn, c.lastNameEn);
  const father = c.fatherFullName || c.fatherName;
  const base = {
    registrationNo: c.certificateNumber,
    certificateNumber: c.certificateNumber,
    qrCodeValue: c.qrCodeValue,
    source: c.source,
    receiptNumber: c.receiptNumber,
  };

  if (type === "BAPTISM" || type === "BIRTH") {
    return clean({
      ...base,
      properName: first,
      familyName: join(c.middleName, c.lastName),
      christianName: c.christianName,
      fatherName: father,
      motherName: c.motherName,
      godParentName: type === "BAPTISM" ? c.godParentName : undefined,
      country: c.country,
      placeOfBirth: c.placeOfBirth,
      nationality: c.nationality,
      citizenship: c.citizenship,
      dateOfBirth: c.dateOfBirth,
      dateOfBaptism: type === "BAPTISM" ? c.eventDate : undefined,
      church: c.originChurchName || c.churchName,
      baptizingPriestName: c.officiatingPriestName,
      __en: clean({
        properName: c.firstNameEn,
        familyName: join(c.middleNameEn, c.lastNameEn),
        fatherName: c.fatherNameEn,
        christianName: c.christianNameEn,
        motherName: c.motherNameEn,
        godParentName: type === "BAPTISM" ? c.godParentNameEn : undefined,
        country: c.countryEn,
        placeOfBirth: c.placeOfBirthEn,
        nationality: c.nationalityEn,
        citizenship: c.citizenshipEn,
        church: c.churchNameEn,
        baptizingPriestName: c.officiatingPriestNameEn,
      }),
    });
  }

  if (type === "WEDDING") {
    const isMale = c.gender === "MALE";
    return clean({
      ...base,
      // the holder is the groom or the bride (by gender); the other one is stored as "spouse"
      groomFullName: isMale ? nameAm : c.spouseFullName,
      brideFullName: !isMale ? nameAm : c.spouseFullName,
      groomNationality: isMale ? c.nationality : c.spouseNationality,
      brideNationality: !isMale ? c.nationality : c.spouseNationality,
      witness1Name: c.witness1Name,
      witness2Name: c.witness2Name,
      witness3Name: c.witness3Name,
      officiatingPriestName: c.officiatingPriestName,
      church: c.originChurchName || c.churchName,
      country: c.country,
      dateOfMarriage: c.eventDate,
      __en: clean({
        groomFullName: isMale ? nameEn : c.spouseFullNameEn,
        brideFullName: !isMale ? nameEn : c.spouseFullNameEn,
        groomNationality: isMale ? c.nationalityEn : c.spouseNationalityEn,
        brideNationality: !isMale ? c.nationalityEn : c.spouseNationalityEn,
        witness1Name: c.witness1NameEn,
        witness2Name: c.witness2NameEn,
        witness3Name: c.witness3NameEn,
        officiatingPriestName: c.officiatingPriestNameEn,
        church: c.churchNameEn,
        country: c.countryEn,
      }),
    });
  }

  // DEATH
  return clean({
    ...base,
    fullName: nameAm,
    sebekaMemberId: c.sebekaMemberId,
    dateOfDeath: c.eventDate,
    burialPlace: c.burialPlace,
    officiant: c.officiatingPriestName,
    remarks: c.notes,
    country: c.country,
    __en: clean({
      fullName: nameEn,
      burialPlace: c.burialPlaceEn,
      officiant: c.officiatingPriestNameEn,
      country: c.countryEn,
    }),
  });
};
