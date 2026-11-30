function Input({
  type = "text",
  value,
  onChange,
  placeholder = "",
  name,
  id,
}) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  );
}

export default Input;
