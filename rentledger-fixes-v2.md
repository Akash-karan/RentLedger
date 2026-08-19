# RentLedger — Change & Fix Requests (Round 2)

## Global

### 1. Rupee symbol misalignment
The "₹" symbol sits slightly lower than the price amount next to it. It should be vertically centered against the digits, wherever a price/amount is displayed across the app (dashboard, properties, history, analytics, etc.).

---

## Properties Page

### 2. File upload icon should reflect file type
Currently, uploaded documents all show a generic "upload" icon. Replace this with the appropriate file-type icon (PDF, image, etc.) using the SVGs already provided in the `public` folder.

### 3. "Remove file" spacing
Add more spacing between the "Remove file" action and the right edge of its container — it currently sits too close.

### 4. Remove "portion" from room naming
Room names/labels should not use the word "portion" anywhere in the UI or copy.

### 5. Input fields should use placeholder text
All input fields on this page should start with placeholder text (grey hint text) rather than a filled/labeled default value.

### 6. Bug — vacant-room property not reflecting on Properties page
When a property is created with a vacant room, it does not show up on the Properties page. Needs investigation and fix.

### 7. "View Document" opens a blank page
Clicking "View Document" currently navigates to a blank page. Replace this with an in-app PDF viewer that lets the user view the document and download it.

---

## Settings Page

### 8. Simplify into a plain profile page
- Remove the "Account" and "Cloud Sync" sections entirely — not needed.
- Replace with a simple profile page containing:
  - **Sign Out** option
  - **Full Name**
  - **Phone**
  - **Email**
  - **Location**
- Every field must have a proper, clearly visible label (no floating/unlabeled text sitting above fields).
- Name and Email should auto-populate/sync from the user's auth details once they log in, rather than being manually entered.
