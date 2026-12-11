import { CheckoutField } from "./CheckoutField";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { PhoneInput } from "../../../components/forms/PhoneInput";
import { CheckoutSectionHeading } from "./CheckoutSectionHeading";

export type OrderPerson = { name: string; family: string; phone: string };
type Contact = OrderPerson & { email: string };
type FieldError = { field: string; message: string } | null;

export function CheckoutContact({ contact, member, prefilled, onChange, error }: {
    contact: Contact;
    member?: boolean;
    prefilled: boolean;
    error: FieldError;
    onChange: (contact: Contact) => void;
}) {
    return <section className="order-block">
        <CheckoutSectionHeading title="주문자 정보" editable
            description={member ? "주문 확인과 수령 안내에 사용할 정보를 입력해 주세요." : "이 브라우저에서는 주문자 전화번호 또는 주문번호로 조회할 수 있어요."} />
        {prefilled && <div className="order-account-note"><Check size={16} aria-hidden="true" />
            <span>로그인한 회원 정보에서 자동으로 불러왔어요.</span>
            <Link to="/mypage?section=profile" target="_blank" rel="noopener">회원 정보 수정</Link>
        </div>}
        <div className="order-form-row">
            <CheckoutField name="contact-name" label="이름 *" error={error}><input required autoComplete="given-name" placeholder="이름 입력" value={contact.name} onChange={(event) => onChange({ ...contact, name: event.target.value })} /></CheckoutField>
            <CheckoutField name="contact-family" label="성 *" error={error}><input required autoComplete="family-name" placeholder="성 입력" value={contact.family} onChange={(event) => onChange({ ...contact, family: event.target.value })} /></CheckoutField>
            <CheckoutField name="email" label="이메일 *" error={error}><input required autoComplete="email" type="email" placeholder="example@example.com" value={contact.email} onChange={(event) => onChange({ ...contact, email: event.target.value })} /></CheckoutField>
            <CheckoutField name="contact-phone" label="전화번호 *" error={error}><PhoneInput required autoComplete="tel" pattern="[0-9]{2,3}-[0-9]{3,4}-[0-9]{4}" placeholder="010-0000-0000" value={contact.phone} onValueChange={(phone) => onChange({ ...contact, phone })} /></CheckoutField>
        </div>
        <label className="order-checkbox"><input type="checkbox" name="newsletter" />스페셜라이즈드 소식과 업데이트를 받아볼래요 (선택)</label>
    </section>;
}

export function RecipientFields({ recipient, onChange, requireFamily, error, prefix = "recipient" }: { prefix?: string; recipient: OrderPerson; requireFamily: boolean; onChange: (recipient: OrderPerson) => void; error: FieldError }) {
    return <div className="order-form-row order-form-row--three">
        <CheckoutField name={`${prefix}-name`} label="이름 *" error={error}><input required placeholder="수령인 이름" value={recipient.name} onChange={(event) => onChange({ ...recipient, name: event.target.value })} /></CheckoutField>
        <CheckoutField name={`${prefix}-family`} label={requireFamily ? "성 *" : "성"} error={error}><input required={requireFamily} placeholder="수령인 성" value={recipient.family} onChange={(event) => onChange({ ...recipient, family: event.target.value })} /></CheckoutField>
        <CheckoutField name={`${prefix}-phone`} label="전화번호 *" error={error}><PhoneInput required pattern="[0-9]{2,3}-[0-9]{3,4}-[0-9]{4}" placeholder="010-0000-0000" value={recipient.phone} onValueChange={(phone) => onChange({ ...recipient, phone })} /></CheckoutField>
    </div>;
}
